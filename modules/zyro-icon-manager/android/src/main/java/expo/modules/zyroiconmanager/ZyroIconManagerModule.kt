package expo.modules.zyroiconmanager

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ZyroIconManagerModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw IllegalStateException("React context unavailable")

  private val iconAliases = mapOf(
    "classic" to ".LauncherAliasClassic",
    "pure-white" to ".LauncherAliasPureWhite",
    "mint-glow" to ".LauncherAliasMintGlow",
    "midnight" to ".LauncherAliasMidnight",
    "emerald" to ".LauncherAliasEmerald",
    "slate" to ".LauncherAliasSlateMinimal",
    "carbon" to ".LauncherAliasCarbonLime"
  )

  override fun definition() = ModuleDefinition {
    Name("ZyroIconManager")

    AsyncFunction("getActiveLauncherIconAsync") {
      val pm = context.packageManager
      val pkg = context.packageName

      for ((id, suffix) in iconAliases) {
        val component = ComponentName(pkg, "$pkg$suffix")
        val state = pm.getComponentEnabledSetting(component)
        if (state == PackageManager.COMPONENT_ENABLED_STATE_ENABLED) {
          return@AsyncFunction mapOf(
            "supported" to true,
            "activeIconId" to id
          )
        }
      }

      return@AsyncFunction mapOf(
        "supported" to true,
        "activeIconId" to "classic"
      )
    }

    AsyncFunction("setLauncherIconAsync") { iconId: String ->
      val targetSuffix = iconAliases[iconId]
        ?: return@AsyncFunction mapOf(
          "supported" to true,
          "applied" to false,
          "reason" to "unknown-icon-id"
        )

      val pm = context.packageManager
      val pkg = context.packageName
      val targetComponent = ComponentName(pkg, "$pkg$targetSuffix")

      // Verify activity-aliases were compiled into AndroidManifest.xml before switching
      val aliasExists = try {
        @Suppress("DEPRECATION")
        pm.getActivityInfo(targetComponent, PackageManager.MATCH_DISABLED_COMPONENTS)
        true
      } catch (_: Exception) {
        false
      }

      if (!aliasExists) {
        return@AsyncFunction mapOf(
          "supported" to false,
          "applied" to false,
          "reason" to "aliases-not-compiled-rebuild-required"
        )
      }

      return@AsyncFunction try {
        // Enable selected launcher alias first, then disable the other 6 cleanly
        pm.setComponentEnabledSetting(
          targetComponent,
          PackageManager.COMPONENT_ENABLED_STATE_ENABLED,
          PackageManager.DONT_KILL_APP
        )

        for ((id, suffix) in iconAliases) {
          if (id != iconId) {
            val comp = ComponentName(pkg, "$pkg$suffix")
            pm.setComponentEnabledSetting(
              comp,
              PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
              PackageManager.DONT_KILL_APP
            )
          }
        }

        mapOf(
          "supported" to true,
          "applied" to true,
          "activeIconId" to iconId,
          "reason" to "ok"
        )
      } catch (e: Exception) {
        mapOf(
          "supported" to true,
          "applied" to false,
          "reason" to (e.message ?: "component-switch-failed")
        )
      }
    }
  }
}
