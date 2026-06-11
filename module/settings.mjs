// module/settings.mjs - Daggerheart GM HUD Settings (GM-Only Fix)

const MODULE_ID = "daggerheart-gm-hud";

// Export the SETTINGS constant
export const SETTINGS = {
  theme: "theme",
  customFrame: "customFrame", 
  ringFrameScale: "ringFrameScale",
  disableRingFrames: "disableRingFrames",
  debug: "debug"
};

export function getSetting(key) {
  return game.settings.get(MODULE_ID, key);
}

export async function setSetting(key, value) {
  return game.settings.set(MODULE_ID, key, value);
}

// Move this function outside and make it available
function updateRingFrameScale(value) {
  // Match the CSS default of 84px for the new layout
  const baseSize = 100;
  const scaleFactor = 1 + (value / 100);
  const newSize = Math.round(baseSize * scaleFactor);
  
  document.documentElement.style.setProperty('--dgm-ring-scale', `${newSize}px`);
  
  if (getSetting(SETTINGS.debug)) {
    console.log(`[GM HUD] Ring frame scale updated to ${value}% (${newSize}px)`);
  }
}

function updateRingFrameVisibility() {
  const disabled = getSetting("disableRingFrames");
  
  console.log("[GM HUD Debug] updateRingFrameVisibility called");
  console.log("[GM HUD Debug] Ring frames disabled:", disabled);
  
  if (disabled) {
    // Hide all ring frames by adding a CSS class
    document.documentElement.classList.add('dgm-disable-rings');
    console.log("[GM HUD Debug] Added dgm-disable-rings class");
  } else {
    // Remove the disable class
    document.documentElement.classList.remove('dgm-disable-rings');
    console.log("[GM HUD Debug] Removed dgm-disable-rings class");
    
    // Handle custom frames normally
    const customFrame = getSetting(SETTINGS.customFrame);
    console.log("[GM HUD Debug] Custom frame setting value:", customFrame);
    
    if (customFrame && customFrame.trim()) {
      // Use custom frame - apply to all HUD instances
      const imagePath = customFrame.startsWith('/') ? customFrame : `/${customFrame}`;
      const frameUrl = `url("${imagePath}")`;
      console.log("[GM HUD Debug] Setting custom frame URL:", frameUrl);
      
      // Set on document root for global access
      document.documentElement.style.setProperty('--dgm-ring-frame', frameUrl);
      
      // Also set on any existing HUD instances to override theme
      const hudElements = document.querySelectorAll('.daggerheart-gm-hud');
      hudElements.forEach(hud => {
        hud.style.setProperty('--dgm-ring-frame', frameUrl);
        console.log("[GM HUD Debug] Applied custom frame to HUD element:", hud);
      });
      
      // Verify it was set
      const actualValue = document.documentElement.style.getPropertyValue('--dgm-ring-frame');
      console.log("[GM HUD Debug] Actual CSS property value:", actualValue);
    } else {
      // No custom frame - remove override and let theme CSS handle it
      console.log("[GM HUD Debug] No custom frame, removing CSS property overrides");
      document.documentElement.style.removeProperty('--dgm-ring-frame');
      
      // Remove from any existing HUD instances
      const hudElements = document.querySelectorAll('.daggerheart-gm-hud');
      hudElements.forEach(hud => {
        hud.style.removeProperty('--dgm-ring-frame');
        console.log("[GM HUD Debug] Removed custom frame from HUD element:", hud);
      });
    }
  }
  
  // Log current CSS custom properties
  const currentRingFrame = getComputedStyle(document.documentElement).getPropertyValue('--dgm-ring-frame');
  console.log("[GM HUD Debug] Final computed --dgm-ring-frame value:", currentRingFrame);
}

export function registerGMHUDSettings() {
  
  // Theme Selector - CLIENT SCOPED (each user can choose their own theme)
  game.settings.register(MODULE_ID, SETTINGS.theme, {
    name: "GM HUD 테마",
    hint: "GM HUD 인터페이스의 색상 테마를 선택합니다.",
    scope: "world",
    config: true, // Always show, we'll filter in the settings menu render hook
    type: String,
    choices: {
      "default": "기본",
      "shadowveil": "Shadowveil", 
      "ironclad": "Ironclad",
      "wildfire": "Wildfire",
      "frostbite": "Frostbite"
    },
    default: "default",
    onChange: (value) => {
      // Apply theme logic here if needed
      debugLog(`Theme changed to: ${value}`);
    }
  });

  // Custom Frame File Picker - WORLD SCOPED with GM restriction
  game.settings.register(MODULE_ID, SETTINGS.customFrame, {
    name: "사용자 지정 링 프레임",
    hint: "초상화와 공격 원에 사용할 사용자 지정 링 프레임 이미지를 선택합니다. 비워 두면 기본 프레임을 사용합니다.",
    scope: "world",
    config: true, // Always show, we'll filter in the settings menu render hook
    restricted: true, // Only GMs can modify this setting
    type: String,
    default: "",
    filePicker: "image",
    onChange: (value) => {
      updateRingFrameVisibility();
      if (getSetting(SETTINGS.debug)) {
        console.log(`[GM HUD] Custom frame changed to:`, value || 'default');
      }
    }
  });

  // Ring Frame Scale - CLIENT SCOPED (each user can adjust their own scale)
  game.settings.register(MODULE_ID, SETTINGS.ringFrameScale, {
    name: "링 프레임 크기",
    hint: "링 프레임 오버레이의 크기를 조정합니다. 0은 기본 크기이며, 음수는 더 작게, 양수는 더 크게 만듭니다.",
    scope: "world",
    config: true, // Always show, we'll filter in the settings menu render hook
    type: Number,
    range: {
      min: -30,
      max: 30,
      step: 1
    },
    default: 0,
    onChange: (value) => {
      updateRingFrameScale(value);
    }
  });

  // Disable Ring Frames - CLIENT SCOPED (each user can choose)
  game.settings.register(MODULE_ID, "disableRingFrames", {
    name: "링 프레임 비활성화",
    hint: "초상화의 모든 링 프레임 오버레이를 숨깁니다 (토큰에 이미 프레임이 있는 경우 유용).",
    scope: "world",
    config: true, // Always show, we'll filter in the settings menu render hook
    type: Boolean,
    default: false,
    onChange: (value) => {
      updateRingFrameVisibility();
      if (getSetting(SETTINGS.debug)) {
        console.log(`[GM HUD] Ring frames ${value ? 'disabled' : 'enabled'}`);
      }
    }
  });

  // Debug Mode - CLIENT SCOPED (each user can enable their own debug)
  game.settings.register(MODULE_ID, SETTINGS.debug, {
    name: "디버그 모드",
    hint: "GM HUD 모듈의 디버그 콘솔 메시지를 활성화합니다.",
    scope: "world",
    config: true, // Always show, we'll filter in the settings menu render hook
    type: Boolean,
    default: false,
    onChange: (value) => {
      if (value) {
        console.log(`[GM HUD] Debug mode enabled`);
      }
    }
  });

  // Initialize settings on ready
  Hooks.once("ready", () => {
    // Only initialize if user is GM
    if (!game.user?.isGM) return;
    
    // Initialize ring frame visibility (handles both custom frames and disable setting)
    updateRingFrameVisibility();
    
    // Initialize ring frame scale
    const scale = getSetting(SETTINGS.ringFrameScale) || 0;
    updateRingFrameScale(scale);
    
    // Hook into the settings form to add live slider updates
    Hooks.on("renderSettingsConfig", (app, html) => {
      // Convert html to jQuery object if it isn't already (Foundry v13 compatibility)
      const $html = html instanceof jQuery ? html : $(html);
      
      const slider = $html.find(`input[name="${MODULE_ID}.${SETTINGS.ringFrameScale}"]`);
      if (slider.length) {
        debugLog("Ring frame scale slider found, adding live updates");
        
        // Add live input event listener
        slider.on('input', function() {
          const value = parseInt(this.value);
          updateRingFrameScale(value);
        });
      } else {
        debugLog("Ring frame scale slider not found");
      }
    });
  });

  // Hide GM HUD settings from non-GM users
  Hooks.on("renderSettingsConfig", (app, html) => {
    // Only hide settings if user is not GM
    if (game.user?.isGM) return;
    
    // Convert html to jQuery object if it isn't already
    const $html = html instanceof jQuery ? html : $(html);
    
    // Hide all GM HUD settings for non-GM users
    const gmHudSettings = [
      `${MODULE_ID}.${SETTINGS.theme}`,
      `${MODULE_ID}.${SETTINGS.customFrame}`,
      `${MODULE_ID}.${SETTINGS.ringFrameScale}`,
      `${MODULE_ID}.disableRingFrames`,
      `${MODULE_ID}.${SETTINGS.debug}`
    ];
    
    gmHudSettings.forEach(settingName => {
      const settingElement = $html.find(`[name="${settingName}"]`).closest('.form-group');
      if (settingElement.length) {
        settingElement.hide();
        console.log(`[GM HUD] Hidden setting from player: ${settingName}`);
      }
    });
  });
}

// Debug helper function - safe to call before settings are registered
export function debugLog(message, ...args) {
  try {
    if (getSetting(SETTINGS.debug)) {
      console.log(`[GM HUD Debug]`, message, ...args);
    }
  } catch (err) {
    // Settings not registered yet - fail silently
    // This can happen during module initialization
  }
}

// Theme helper function
export function getCurrentTheme() {
  return getSetting(SETTINGS.theme) || "default";
}

// Apply theme to element
export function applyThemeToElement(element) {
  if (!element) return;
  
  const currentTheme = getCurrentTheme();
  
  // Remove existing theme classes
  element.classList.forEach(cls => {
    if (cls.startsWith('dgm-theme-')) {
      element.classList.remove(cls);
    }
  });
  
  // Apply current theme
  element.classList.add(`dgm-theme-${currentTheme}`);
  
  // Check if we have a custom frame that should override the theme
  try {
    const customFrame = getSetting(SETTINGS.customFrame);
    if (customFrame && customFrame.trim() && !getSetting("disableRingFrames")) {
      const imagePath = customFrame.startsWith('/') ? customFrame : `/${customFrame}`;
      const frameUrl = `url("${imagePath}")`;
      element.style.setProperty('--dgm-ring-frame', frameUrl);
      debugLog(`Applied custom frame "${customFrame}" to themed element`);
    }
  } catch (err) {
    // Settings might not be ready yet
    debugLog("Could not apply custom frame - settings not ready");
  }
  
  debugLog(`Applied theme "${currentTheme}" to element`, element);
}