package expo.modules.zyrosoundpool

import android.media.AudioAttributes
import android.media.SoundPool
import android.net.Uri
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.util.concurrent.ConcurrentHashMap

class ZyroSoundPoolModule : Module() {
  private val loadedSounds = ConcurrentHashMap<String, Int>()
  private val readySoundIds = ConcurrentHashMap.newKeySet<Int>()

  private val soundPool: SoundPool by lazy {
    val attrs = AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()

    SoundPool.Builder()
      .setMaxStreams(6)
      .setAudioAttributes(attrs)
      .build()
      .apply {
        setOnLoadCompleteListener { _, sampleId, status ->
          if (status == 0) {
            readySoundIds.add(sampleId)
          }
        }
      }
  }

  override fun definition() = ModuleDefinition {
    Name("ZyroSoundPool")

    AsyncFunction("loadSoundAsync") { soundKey: String, uriString: String ->
      val parsed = Uri.parse(uriString)
      val filePath = when (parsed.scheme) {
        "file" -> parsed.path
        null -> uriString
        else -> null
      } ?: return@AsyncFunction false

      if (!File(filePath).exists()) {
        return@AsyncFunction false
      }

      if (loadedSounds.containsKey(soundKey)) {
        return@AsyncFunction true
      }

      val sampleId = soundPool.load(filePath, 1)
      if (sampleId > 0) {
        loadedSounds[soundKey] = sampleId
        true
      } else {
        false
      }
    }

    Function("playSound") { soundKey: String, volume: Float ->
      val sampleId = loadedSounds[soundKey] ?: return@Function false
      if (!readySoundIds.contains(sampleId)) {
        return@Function false
      }
      val bounded = volume.coerceIn(0f, 1f)
      soundPool.play(sampleId, bounded, bounded, 1, 0, 1.0f) != 0
    }

    Function("releaseAll") {
      loadedSounds.clear()
      readySoundIds.clear()
      soundPool.release()
      true
    }

    OnDestroy {
      loadedSounds.clear()
      readySoundIds.clear()
      try {
        soundPool.release()
      } catch (_: Exception) {
      }
    }
  }
}
