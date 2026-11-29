package expo.modules.zyrosimmanager

import android.Manifest
import android.annotation.SuppressLint
import android.content.Context
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.CallLog
import android.telecom.PhoneAccountHandle
import android.telecom.TelecomManager
import android.telephony.SubscriptionInfo
import android.telephony.SubscriptionManager
import android.telephony.TelephonyManager
import androidx.core.content.ContextCompat
import expo.modules.interfaces.permissions.Permissions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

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
