package expo.modules.zyrosimmanager

import android.Manifest
import android.annotation.SuppressLint
import android.content.ContentValues
import android.content.Context
import android.content.pm.PackageManager
import android.media.MediaMetadataRetriever
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.provider.CallLog
import android.provider.MediaStore
import android.provider.OpenableColumns
import android.telecom.PhoneAccountHandle
import android.telecom.TelecomManager
import android.telephony.SubscriptionInfo
import android.telephony.SubscriptionManager
import android.telephony.TelephonyManager
import android.webkit.MimeTypeMap
import androidx.core.content.ContextCompat
import expo.modules.interfaces.permissions.Permissions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.InputStream

class ZyroSimManagerModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw IllegalStateException("React context unavailable")

  override fun definition() = ModuleDefinition {
    Name("ZyroSimManager")

    AsyncFunction("getSimSubscriptionsAsync") {
      val hasReadPhoneState = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.READ_PHONE_STATE
      ) == PackageManager.PERMISSION_GRANTED

      if (!hasReadPhoneState) {
        return@AsyncFunction mapOf(
          "supported" to true,
          "permissionGranted" to false,
          "reason" to "permission-denied",
          "sims" to emptyList<Map<String, Any?>>()
        )
      }

      val subscriptionManager =
        context.getSystemService(Context.TELEPHONY_SUBSCRIPTION_SERVICE) as? SubscriptionManager
          ?: return@AsyncFunction mapOf(
            "supported" to false,
            "permissionGranted" to true,
            "reason" to "subscription-manager-unavailable",
            "sims" to emptyList<Map<String, Any?>>()
          )

      val rawList = queryActiveSubscriptions(subscriptionManager)
      val hasReadNumbers = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        ContextCompat.checkSelfPermission(
          context,
          Manifest.permission.READ_PHONE_NUMBERS
        ) == PackageManager.PERMISSION_GRANTED
      } else {
        true
      }

      val sims = rawList
        .sortedBy { it.simSlotIndex }
        .map { info ->
          val slotNumber = if (info.simSlotIndex >= 0) info.simSlotIndex + 1 else 1
          val displayName = info.displayName?.toString()?.takeIf { it.isNotBlank() }
            ?: info.carrierName?.toString()?.takeIf { it.isNotBlank() }
            ?: "SIM $slotNumber"
          val carrierName = info.carrierName?.toString() ?: ""
          val isEmbedded = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            info.isEmbedded
          } else {
            false
          }
          val number = readPhoneNumberSafely(subscriptionManager, info, hasReadNumbers)

          mapOf(
            "subscriptionId" to info.subscriptionId,
            "slotIndex" to info.simSlotIndex,
            "slotNumber" to slotNumber,
            "displayName" to displayName,
            "carrierName" to carrierName,
            "isEmbedded" to isEmbedded,
            "number" to number
          )
        }

      return@AsyncFunction mapOf(
        "supported" to true,
        "permissionGranted" to true,
        "reason" to if (sims.isEmpty()) "no-active-sims" else "ok",
        "sims" to sims
      )
    }

    AsyncFunction("requestSimPermissionsAsync") { promise: Promise ->
      val permissionsManager = appContext.permissions
        ?: return@AsyncFunction promise.reject("ERR_PERMISSIONS", "Permissions manager unavailable", null)

      val requested = mutableListOf(
        Manifest.permission.READ_PHONE_STATE,
        Manifest.permission.CALL_PHONE
      )
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        requested.add(Manifest.permission.READ_PHONE_NUMBERS)
      }

      Permissions.askForPermissionsWithPermissionsManager(
        permissionsManager,
        promise,
        *requested.toTypedArray()
      )
    }

    AsyncFunction("placeCallWithSimAsync") { phoneNumber: String, subscriptionId: Int ->
      val sanitized = phoneNumber.replace(Regex("[^\\d+*#]"), "")
      if (sanitized.isBlank()) {
        return@AsyncFunction mapOf(
          "initiated" to false,
          "fallbackRequired" to false,
          "reason" to "empty-number"
        )
      }

      val hasCallPermission = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.CALL_PHONE
      ) == PackageManager.PERMISSION_GRANTED

      if (!hasCallPermission) {
        return@AsyncFunction mapOf(
          "initiated" to false,
          "fallbackRequired" to true,
          "reason" to "call-permission-denied"
        )
      }

      val telecomManager = context.getSystemService(Context.TELECOM_SERVICE) as? TelecomManager
        ?: return@AsyncFunction mapOf(
          "initiated" to false,
          "fallbackRequired" to true,
          "reason" to "telecom-unavailable"
        )

      val handle = resolvePhoneAccountHandle(telecomManager, subscriptionId)
        ?: return@AsyncFunction mapOf(
          "initiated" to false,
          "fallbackRequired" to true,
          "reason" to "phone-account-handle-unavailable"
        )

      return@AsyncFunction try {
        val extras = Bundle().apply {
          putParcelable(TelecomManager.EXTRA_PHONE_ACCOUNT_HANDLE, handle)
        }
        val uri = Uri.fromParts("tel", sanitized, null)
        @SuppressLint("MissingPermission")
        telecomManager.placeCall(uri, extras)
        mapOf(
          "initiated" to true,
          "fallbackRequired" to false,
          "reason" to "ok"
        )
      } catch (e: SecurityException) {
        mapOf(
          "initiated" to false,
          "fallbackRequired" to true,
          "reason" to "security-exception"
        )
      } catch (e: Exception) {
        mapOf(
          "initiated" to false,
          "fallbackRequired" to true,
          "reason" to (e.message ?: "place-call-failed")
        )
      }
    }

    AsyncFunction("requestCallLogPermissionAsync") { promise: Promise ->
      val permissionsManager = appContext.permissions
        ?: return@AsyncFunction promise.reject("ERR_PERMISSIONS", "Permissions manager unavailable", null)

      Permissions.askForPermissionsWithPermissionsManager(
        permissionsManager,
        promise,
        Manifest.permission.READ_CALL_LOG
      )
    }

    AsyncFunction("getCallLogsForNumbersAsync") { rawNumbers: List<String>, limit: Int ->
      val hasCallLogPermission = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.READ_CALL_LOG
      ) == PackageManager.PERMISSION_GRANTED

      if (!hasCallLogPermission) {
        return@AsyncFunction mapOf(
          "supported" to true,
          "permissionGranted" to false,
          "calls" to emptyList<Map<String, Any?>>()
        )
      }

      val targetKeys = rawNumbers
        .mapNotNull { normalizeCompareKey(it) }
        .toSet()

      if (targetKeys.isEmpty()) {
        return@AsyncFunction mapOf(
          "supported" to true,
          "permissionGranted" to true,
          "calls" to emptyList<Map<String, Any?>>()
        )
      }

      val maxResults = limit.coerceIn(1, 50)
      val subSlotMap = buildSubscriptionSlotMap()
      val results = mutableListOf<Map<String, Any?>>()

      val projection = arrayOf(
        CallLog.Calls._ID,
        CallLog.Calls.NUMBER,
        CallLog.Calls.TYPE,
        CallLog.Calls.DATE,
        CallLog.Calls.DURATION,
        CallLog.Calls.PHONE_ACCOUNT_ID
      )

      try {
        @SuppressLint("MissingPermission")
        val cursor = context.contentResolver.query(
          CallLog.Calls.CONTENT_URI,
          projection,
          null,
          null,
          "${CallLog.Calls.DATE} DESC"
        )
        cursor?.use { c ->
          val idIdx = c.getColumnIndex(CallLog.Calls._ID)
          val numIdx = c.getColumnIndex(CallLog.Calls.NUMBER)
          val typeIdx = c.getColumnIndex(CallLog.Calls.TYPE)
          val dateIdx = c.getColumnIndex(CallLog.Calls.DATE)
          val durIdx = c.getColumnIndex(CallLog.Calls.DURATION)
          val acctIdx = c.getColumnIndex(CallLog.Calls.PHONE_ACCOUNT_ID)

          var scanned = 0
          while (c.moveToNext() && results.size < maxResults && scanned < 600) {
            scanned += 1
            val num = if (numIdx >= 0) c.getString(numIdx) ?: "" else ""
            val key = normalizeCompareKey(num) ?: continue
            if (!targetKeys.contains(key)) continue

            val rawType = if (typeIdx >= 0) c.getInt(typeIdx) else CallLog.Calls.INCOMING_TYPE
            val typeStr = when (rawType) {
              CallLog.Calls.OUTGOING_TYPE -> "outgoing"
              CallLog.Calls.MISSED_TYPE -> "missed"
              CallLog.Calls.REJECTED_TYPE -> "cancelled"
              else -> "incoming"
            }

            val dateMs = if (dateIdx >= 0) c.getLong(dateIdx) else 0L
            val durationSec = if (durIdx >= 0) c.getLong(durIdx) else 0L
            val acctId = if (acctIdx >= 0) c.getString(acctIdx) ?: "" else ""
            val simSlot = resolveSimSlot(acctId, subSlotMap)

            results.add(
              mapOf(
                "id" to (if (idIdx >= 0) c.getString(idIdx) else "${dateMs}_${scanned}"),
                "number" to num,
                "type" to typeStr,
                "timestamp" to dateMs,
                "durationSeconds" to durationSec,
                "sim" to simSlot
              )
            )
          }
        }
      } catch (_: Exception) {
        return@AsyncFunction mapOf(
          "supported" to true,
          "permissionGranted" to true,
          "calls" to emptyList<Map<String, Any?>>()
        )
      }

      return@AsyncFunction mapOf(
        "supported" to true,
        "permissionGranted" to true,
        "calls" to results
      )
    }

    AsyncFunction("getAllRecentCallLogsAsync") { limit: Int ->
      val hasCallLogPermission = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.READ_CALL_LOG
      ) == PackageManager.PERMISSION_GRANTED

      if (!hasCallLogPermission) {
        return@AsyncFunction mapOf(
          "supported" to true,
          "permissionGranted" to false,
          "calls" to emptyList<Map<String, Any?>>()
        )
      }

      val maxResults = limit.coerceIn(1, 200)
      val subSlotMap = buildSubscriptionSlotMap()
      val results = mutableListOf<Map<String, Any?>>()

      val projection = arrayOf(
        CallLog.Calls._ID,
        CallLog.Calls.CACHED_NAME,
        CallLog.Calls.NUMBER,
        CallLog.Calls.TYPE,
        CallLog.Calls.DATE,
        CallLog.Calls.DURATION,
        CallLog.Calls.PHONE_ACCOUNT_ID
      )

      try {
        @SuppressLint("MissingPermission")
        val cursor = context.contentResolver.query(
          CallLog.Calls.CONTENT_URI,
          projection,
          null,
          null,
          "${CallLog.Calls.DATE} DESC"
        )
        cursor?.use { c ->
          val idIdx = c.getColumnIndex(CallLog.Calls._ID)
          val nameIdx = c.getColumnIndex(CallLog.Calls.CACHED_NAME)
          val numIdx = c.getColumnIndex(CallLog.Calls.NUMBER)
          val typeIdx = c.getColumnIndex(CallLog.Calls.TYPE)
          val dateIdx = c.getColumnIndex(CallLog.Calls.DATE)
          val durIdx = c.getColumnIndex(CallLog.Calls.DURATION)
          val acctIdx = c.getColumnIndex(CallLog.Calls.PHONE_ACCOUNT_ID)

          while (c.moveToNext() && results.size < maxResults) {
            val num = if (numIdx >= 0) c.getString(numIdx) ?: "" else ""
            val cachedName = if (nameIdx >= 0) c.getString(nameIdx) ?: "" else ""
            val rawType = if (typeIdx >= 0) c.getInt(typeIdx) else CallLog.Calls.INCOMING_TYPE
            val typeStr = when (rawType) {
              CallLog.Calls.OUTGOING_TYPE -> "outgoing"
              CallLog.Calls.MISSED_TYPE -> "missed"
              CallLog.Calls.REJECTED_TYPE -> "cancelled"
              else -> "incoming"
            }
            val dateMs = if (dateIdx >= 0) c.getLong(dateIdx) else 0L
            val durationSec = if (durIdx >= 0) c.getLong(durIdx) else 0L
            val acctId = if (acctIdx >= 0) c.getString(acctIdx) ?: "" else ""
            val simSlot = resolveSimSlot(acctId, subSlotMap)

            results.add(
              mapOf(
                "id" to (if (idIdx >= 0) c.getString(idIdx) else "${dateMs}_${results.size}"),
                "cachedName" to cachedName,
                "number" to num,
                "type" to typeStr,
                "timestamp" to dateMs,
                "durationSeconds" to durationSec,
                "sim" to simSlot
              )
            )
          }
        }
      } catch (_: Exception) {
        return@AsyncFunction mapOf(
          "supported" to true,
          "permissionGranted" to true,
          "calls" to emptyList<Map<String, Any?>>()
        )
      }

      return@AsyncFunction mapOf(
        "supported" to true,
        "permissionGranted" to true,
        "calls" to results
      )
    }

    AsyncFunction("persistMediaFileAsync") { sourceUriString: String, folderName: String, filePrefix: String ->
      try {
        val safeFolder = folderName.replace(Regex("[^a-zA-Z0-9_-]"), "_").ifBlank { "media" }
        val safePrefix = filePrefix.replace(Regex("[^a-zA-Z0-9_-]"), "_").ifBlank { "zyro" }
        val parsed = Uri.parse(sourceUriString)

        val resolver = context.contentResolver
        val mimeType = when (parsed.scheme) {
          "content" -> resolver.getType(parsed)
          else -> MimeTypeMap.getSingleton().getMimeTypeFromExtension(
            MimeTypeMap.getFileExtensionFromUrl(sourceUriString).lowercase()
          )
        } ?: inferMimeFromPath(sourceUriString)

        val ext = inferExtension(sourceUriString, mimeType)
        val mediaRoot = File(context.filesDir, "zyro_media/$safeFolder")
        if (!mediaRoot.exists()) {
          mediaRoot.mkdirs()
        }

        val targetName = "${safePrefix}_${System.currentTimeMillis()}.$ext"
        val destFile = File(mediaRoot, targetName)

        // If already stored inside our durable directory, keep as-is.
        if (parsed.scheme == "file" && parsed.path != null) {
          val existing = File(parsed.path!!)
          if (existing.exists() && existing.canonicalPath.startsWith(mediaRoot.canonicalPath)) {
            return@AsyncFunction mapOf(
              "persisted" to true,
              "uri" to Uri.fromFile(existing).toString(),
              "filename" to existing.name,
              "mimeType" to mimeType,
              "sizeBytes" to existing.length()
            )
          }
        }

        openUriInputStream(sourceUriString)?.use { input ->
          FileOutputStream(destFile).use { output ->
            input.copyTo(output, bufferSize = 16384)
          }
        } ?: return@AsyncFunction mapOf(
          "persisted" to false,
          "uri" to sourceUriString,
          "filename" to "",
          "mimeType" to mimeType,
          "sizeBytes" to 0L
        )

        mapOf(
          "persisted" to true,
          "uri" to Uri.fromFile(destFile).toString(),
          "filename" to targetName,
          "mimeType" to mimeType,
          "sizeBytes" to destFile.length()
        )
      } catch (_: Exception) {
        mapOf(
          "persisted" to false,
          "uri" to sourceUriString,
          "filename" to "",
          "mimeType" to "",
          "sizeBytes" to 0L
        )
      }
    }

    AsyncFunction("checkFileExistsAsync") { uriString: String ->
      try {
        val parsed = Uri.parse(uriString)
        when (parsed.scheme) {
          "file", null -> {
            val filePath = parsed.path ?: uriString
            val file = File(filePath)
            mapOf(
              "exists" to (file.exists() && file.length() > 0L),
              "sizeBytes" to (if (file.exists()) file.length() else 0L)
            )
          }
          "content" -> {
            context.contentResolver.openAssetFileDescriptor(parsed, "r")?.use { afd ->
              mapOf("exists" to true, "sizeBytes" to afd.length.coerceAtLeast(0L))
            } ?: mapOf("exists" to false, "sizeBytes" to 0L)
          }
          else -> mapOf("exists" to false, "sizeBytes" to 0L)
        }
      } catch (_: Exception) {
        mapOf("exists" to false, "sizeBytes" to 0L)
      }
    }

    AsyncFunction("deleteLocalFileAsync") { uriString: String ->
      try {
        val parsed = Uri.parse(uriString)
        val filePath = when (parsed.scheme) {
          "file" -> parsed.path
          null -> uriString
          else -> null
        } ?: return@AsyncFunction false

        val target = File(filePath)
        val canonicalTarget = target.canonicalPath
        val filesRoot = context.filesDir.canonicalPath
        val cacheRoot = context.cacheDir.canonicalPath
        if (!canonicalTarget.startsWith(filesRoot) && !canonicalTarget.startsWith(cacheRoot)) {
          return@AsyncFunction false
        }
        if (target.exists()) target.delete() else true
      } catch (_: Exception) {
        false
      }
    }

    AsyncFunction("getAudioDurationAsync") { uriString: String ->
      val retriever = MediaMetadataRetriever()
      try {
        val parsed = Uri.parse(uriString)
        if (parsed.scheme == "content") {
          retriever.setDataSource(context, parsed)
        } else {
          retriever.setDataSource(parsed.path ?: uriString)
        }
        val durationMs = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0L
        mapOf("supported" to true, "durationSeconds" to (durationMs / 1000.0))
      } catch (_: Exception) {
        mapOf("supported" to false, "durationSeconds" to 0.0)
      } finally {
        try {
          retriever.release()
        } catch (_: Exception) {
        }
      }
    }

    AsyncFunction("exportAudioToDownloadsAsync") { sourceUriString: String, requestedFilename: String, mimeTypeHint: String? ->
      try {
        val resolvedMime = mimeTypeHint?.takeIf { it.isNotBlank() } ?: inferMimeFromPath(sourceUriString)
        val ext = inferExtension(sourceUriString, resolvedMime)
        val cleanBase = requestedFilename
          .replace(Regex("\\.[^.]+$"), "")
          .replace(Regex("[^a-zA-Z0-9._-]"), "_")
          .trim('_')
          .ifBlank { "ZYRO_Recording_${System.currentTimeMillis()}" }
        val finalName = "$cleanBase.$ext"

        val input = openUriInputStream(sourceUriString)
          ?: return@AsyncFunction mapOf(
            "success" to false,
            "alreadyExists" to false,
            "savedUri" to "",
            "displayPath" to "",
            "reason" to "source-file-unavailable"
          )

        input.use { stream ->
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val resolver = context.contentResolver
            val relativePath = "${Environment.DIRECTORY_DOWNLOADS}/ZYRO Call Recordings"
            val selection = "${MediaStore.MediaColumns.DISPLAY_NAME} = ? AND ${MediaStore.MediaColumns.RELATIVE_PATH} = ?"
            val args = arrayOf(finalName, "$relativePath/")

            resolver.query(
              MediaStore.Downloads.EXTERNAL_CONTENT_URI,
              arrayOf(MediaStore.MediaColumns._ID),
              selection,
              args,
              null
            )?.use { cursor ->
              if (cursor.moveToFirst()) {
                val id = cursor.getLong(0)
                val existingUri = Uri.withAppendedPath(MediaStore.Downloads.EXTERNAL_CONTENT_URI, id.toString())
                return@AsyncFunction mapOf(
                  "success" to true,
                  "alreadyExists" to true,
                  "savedUri" to existingUri.toString(),
                  "displayPath" to "Downloads/ZYRO Call Recordings/$finalName",
                  "reason" to "already-exported"
                )
              }
            }

            val values = ContentValues().apply {
              put(MediaStore.MediaColumns.DISPLAY_NAME, finalName)
              put(MediaStore.MediaColumns.MIME_TYPE, resolvedMime)
              put(MediaStore.MediaColumns.RELATIVE_PATH, relativePath)
              put(MediaStore.Downloads.IS_PENDING, 1)
            }

            val destUri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
              ?: return@AsyncFunction mapOf(
                "success" to false,
                "alreadyExists" to false,
                "savedUri" to "",
                "displayPath" to "",
                "reason" to "mediastore-insert-failed"
              )

            try {
              resolver.openOutputStream(destUri)?.use { out ->
                stream.copyTo(out, bufferSize = 16384)
              } ?: throw IllegalStateException("Cannot open output stream")

              val doneValues = ContentValues().apply {
                put(MediaStore.Downloads.IS_PENDING, 0)
              }
              resolver.update(destUri, doneValues, null, null)

              return@AsyncFunction mapOf(
                "success" to true,
                "alreadyExists" to false,
                "savedUri" to destUri.toString(),
                "displayPath" to "Downloads/ZYRO Call Recordings/$finalName",
                "reason" to "ok"
              )
            } catch (e: Exception) {
              try {
                resolver.delete(destUri, null, null)
              } catch (_: Exception) {
              }
              throw e
            }
          } else {
            val downloadsDir = File(
              Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS),
              "ZYRO Call Recordings"
            )
            if (!downloadsDir.exists()) {
              downloadsDir.mkdirs()
            }
            val destFile = File(downloadsDir, finalName)
            if (destFile.exists() && destFile.length() > 0L) {
              return@AsyncFunction mapOf(
                "success" to true,
                "alreadyExists" to true,
                "savedUri" to Uri.fromFile(destFile).toString(),
                "displayPath" to "Downloads/ZYRO Call Recordings/$finalName",
                "reason" to "already-exported"
              )
            }
            FileOutputStream(destFile).use { out ->
              stream.copyTo(out, bufferSize = 16384)
            }
            return@AsyncFunction mapOf(
              "success" to true,
              "alreadyExists" to false,
              "savedUri" to Uri.fromFile(destFile).toString(),
              "displayPath" to "Downloads/ZYRO Call Recordings/$finalName",
              "reason" to "ok"
            )
          }
        }
      } catch (e: Exception) {
        mapOf(
          "success" to false,
          "alreadyExists" to false,
          "savedUri" to "",
          "displayPath" to "",
          "reason" to (e.message ?: "export-failed")
        )
      }
    }

    AsyncFunction("getCallRecordingCapabilitiesAsync") {
      val telecomManager = context.getSystemService(Context.TELECOM_SERVICE) as? TelecomManager
      val defaultDialer = try {
        telecomManager?.defaultDialerPackage
      } catch (_: Exception) {
        null
      }
      val hasRecordAudio = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.RECORD_AUDIO
      ) == PackageManager.PERMISSION_GRANTED

      mapOf(
        "supported" to true,
        "androidSdk" to Build.VERSION.SDK_INT,
        "isDefaultDialer" to (defaultDialer == context.packageName),
        "hasInCallService" to false,
        "hasRecordAudioPermission" to hasRecordAudio,
        "systemVoiceCallCaptureRestricted" to (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q)
      )
    }
  }

  private fun openUriInputStream(uriString: String): InputStream? {
    val parsed = Uri.parse(uriString)
    return when (parsed.scheme) {
      "content" -> context.contentResolver.openInputStream(parsed)
      "file", null -> {
        val file = File(parsed.path ?: uriString)
        if (file.exists()) FileInputStream(file) else null
      }
      else -> null
    }
  }

  private fun inferMimeFromPath(uriString: String): String {
    val ext = MimeTypeMap.getFileExtensionFromUrl(uriString).lowercase()
    return when (ext) {
      "jpg", "jpeg" -> "image/jpeg"
      "png" -> "image/png"
      "webp" -> "image/webp"
      "mp4" -> "video/mp4"
      "mov" -> "video/quicktime"
      "webm" -> "video/webm"
      "m4a" -> "audio/mp4"
      "mp3" -> "audio/mpeg"
      "wav" -> "audio/wav"
      "ogg" -> "audio/ogg"
      "aac" -> "audio/aac"
      "3gp" -> "audio/3gpp"
      else -> "application/octet-stream"
    }
  }

  private fun inferExtension(uriString: String, mimeType: String): String {
    val fromMime = MimeTypeMap.getSingleton().getExtensionFromMimeType(mimeType)?.lowercase()
    if (!fromMime.isNullOrBlank()) return fromMime
    val fromUrl = MimeTypeMap.getFileExtensionFromUrl(uriString).lowercase()
    if (fromUrl.isNotBlank() && fromUrl.length <= 5) return fromUrl
    return when {
      mimeType.startsWith("video/") -> "mp4"
      mimeType.startsWith("image/") -> "jpg"
      mimeType.startsWith("audio/") -> "m4a"
      else -> "bin"
    }
  }

  private fun normalizeCompareKey(raw: String?): String? {
    if (raw.isNullOrBlank()) return null
    val digits = raw.filter { it.isDigit() }
    if (digits.isEmpty()) return null
    return if (digits.length > 10) digits.takeLast(10) else digits
  }

  @SuppressLint("MissingPermission")
  private fun buildSubscriptionSlotMap(): Map<String, Int> {
    val map = mutableMapOf<String, Int>()
    val hasReadPhoneState = ContextCompat.checkSelfPermission(
      context,
      Manifest.permission.READ_PHONE_STATE
    ) == PackageManager.PERMISSION_GRANTED
    if (!hasReadPhoneState) return map

    val subManager =
      context.getSystemService(Context.TELEPHONY_SUBSCRIPTION_SERVICE) as? SubscriptionManager
        ?: return map
    for (info in queryActiveSubscriptions(subManager)) {
      val slot = if (info.simSlotIndex >= 0) info.simSlotIndex + 1 else 1
      map[info.subscriptionId.toString()] = slot
      info.iccId?.takeIf { it.isNotBlank() }?.let { map[it] = slot }
    }
    return map
  }

  private fun resolveSimSlot(accountId: String, subMap: Map<String, Int>): Int? {
    if (accountId.isBlank()) return null
    subMap[accountId]?.let { return it }
    for ((k, slot) in subMap) {
      if (accountId.contains(k)) return slot
    }
    return null
  }

  @SuppressLint("MissingPermission")
  private fun queryActiveSubscriptions(manager: SubscriptionManager): List<SubscriptionInfo> {
    return try {
      manager.activeSubscriptionInfoList ?: emptyList()
    } catch (_: SecurityException) {
      emptyList()
    }
  }

  @SuppressLint("MissingPermission")
  private fun readPhoneNumberSafely(
    manager: SubscriptionManager,
    info: SubscriptionInfo,
    hasReadNumbers: Boolean
  ): String {
    if (!hasReadNumbers) return ""
    return try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        manager.getPhoneNumber(info.subscriptionId) ?: ""
      } else {
        @Suppress("DEPRECATION")
        info.number ?: ""
      }
    } catch (_: SecurityException) {
      ""
    }
  }

  @SuppressLint("MissingPermission")
  private fun resolvePhoneAccountHandle(
    telecomManager: TelecomManager,
    subscriptionId: Int
  ): PhoneAccountHandle? {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      try {
        val telephony = context.getSystemService(Context.TELEPHONY_SERVICE) as? TelephonyManager
        val subTelephony = telephony?.createForSubscriptionId(subscriptionId)
        val handle = subTelephony?.phoneAccountHandle
        if (handle != null) {
          return handle
        }
      } catch (_: Exception) {
        // Fallback to matching TelecomManager call-capable accounts below
      }
    }

    return try {
      val subIdStr = subscriptionId.toString()
      telecomManager.callCapablePhoneAccounts.firstOrNull { account ->
        account.id == subIdStr || account.id.contains(subIdStr)
      }
    } catch (_: SecurityException) {
      null
    }
  }
}
