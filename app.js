/**
 * Woobi — 3D Virtual Fashion Studio & Monorepo Application by Troyz Solutions
 * Full Production System with:
 * - 01 Setup & First Outfit: Welcome, Style preferences, Add your wardrobe, Review item
 * - 02 Daily Outfit Studio: Today, Outfit details, Swap an item, Outfit ready
 * - 03 Style Studio: "Need an outfit?" AI Wardrobe Stylist & "Make your own outfit" Custom Builder
 * - 04 Wardrobe Intelligence: Condition (Clean / In Laundry) & Fit (Tight / Perfect / Loose) Tracking
 * - 05 Wardrobe & History: Your wardrobe, Saved looks, Wear history, Profile
 * - 06 Auth, Premium & Settings: Sign in, Premium, Reminders, Account & privacy
 */

(function () {
  'use strict';

  // =========================================================================
  // 1. DATA MODELS & INITIAL STATE
  // =========================================================================
  const LOOKS_DATA = [
    {
      id: 'look_1',
      title: 'Easy everyday',
      caption: 'A relaxed look for your college day.',
      modelPhoto: 'assets/model_tryon_navy.jpg',
      top: { name: 'Navy shirt', photo: 'assets/navy_shirt.jpg', condition: 'clean', fit: 'perfect' },
      bottom: { name: 'Beige trousers', photo: 'assets/beige_chinos.jpg', condition: 'clean', fit: 'perfect' },
      footwear: { name: 'White sneakers', photo: 'assets/white_sneakers.jpg', condition: 'clean', fit: 'perfect' },
      accessory: { name: 'Leather watch', photo: 'assets/leather_watch.jpg', condition: 'clean', fit: 'perfect' }
    },
    {
      id: 'look_2',
      title: 'Office ready',
      caption: 'Crisp tailored tones suited for AC workdays.',
      modelPhoto: 'assets/model_tryon_linen.jpg',
      top: { name: 'White linen shirt', photo: 'assets/white_linen_shirt.jpg', condition: 'clean', fit: 'loose' },
      bottom: { name: 'Beige trousers', photo: 'assets/beige_chinos.jpg', condition: 'clean', fit: 'perfect' },
      footwear: { name: 'Tan loafers', photo: 'assets/tan_loafers.jpg', condition: 'clean', fit: 'perfect' },
      accessory: { name: 'Leather watch', photo: 'assets/leather_watch.jpg', condition: 'clean', fit: 'perfect' }
    },
    {
      id: 'look_3',
      title: 'Weekend casual',
      caption: 'Lightweight breathable cotton for warm afternoons.',
      modelPhoto: 'assets/model_tryon_kurta.jpg',
      top: { name: 'Olive kurta', photo: 'assets/olive_kurta.jpg', condition: 'clean', fit: 'perfect' },
      bottom: { name: 'Cream palazzo', photo: 'assets/cream_palazzo.jpg', condition: 'clean', fit: 'loose' },
      footwear: { name: 'Tan loafers', photo: 'assets/tan_loafers.jpg', condition: 'clean', fit: 'perfect' },
      accessory: { name: 'Leather watch', photo: 'assets/leather_watch.jpg', condition: 'clean', fit: 'perfect' }
    }
  ];

  // Complete user wardrobe collection with laundry & fit telemetry
  const WARDROBE_ITEMS = [
    { id: 'item_1', name: 'Navy shirt', category: 'Tops', subCategory: 'Shirt', photo: 'assets/navy_shirt.jpg', condition: 'clean', fit: 'perfect' },
    { id: 'item_2', name: 'Beige chinos', category: 'Bottoms', subCategory: 'Pant', photo: 'assets/beige_chinos.jpg', condition: 'clean', fit: 'perfect' },
    { id: 'item_3', name: 'Cream kurta', category: 'Tops', subCategory: 'Kurta', photo: 'assets/olive_kurta.jpg', condition: 'clean', fit: 'perfect' },
    { id: 'item_4', name: 'White sneakers', category: 'Shoes', subCategory: 'Shoe', photo: 'assets/white_sneakers.jpg', condition: 'clean', fit: 'perfect' },
    { id: 'item_5', name: 'Maroon top', category: 'Tops', subCategory: 'Top', photo: 'assets/maroon_top.jpg', condition: 'clean', fit: 'tight' },
    { id: 'item_6', name: 'Dark skirt', category: 'Bottoms', subCategory: 'Skirt', photo: 'assets/dark_skirt.jpg', condition: 'clean', fit: 'perfect' },
    { id: 'item_7', name: 'White linen shirt', category: 'Tops', subCategory: 'Shirt', photo: 'assets/white_linen_shirt.jpg', condition: 'clean', fit: 'loose' },
    { id: 'item_8', name: 'Dark denim', category: 'Bottoms', subCategory: 'Pant', photo: 'assets/dark_denim.jpg', condition: 'dirty', fit: 'perfect' },
    { id: 'item_9', name: 'Tan loafers', category: 'Shoes', subCategory: 'Shoe', photo: 'assets/tan_loafers.jpg', condition: 'clean', fit: 'perfect' },
    { id: 'item_10', name: 'Leather watch', category: 'Accessories', subCategory: 'Accessory', photo: 'assets/leather_watch.jpg', condition: 'clean', fit: 'perfect' },
    { id: 'item_11', name: 'Black trainers', category: 'Shoes', subCategory: 'Shoe', photo: 'assets/black_trainers.jpg', condition: 'clean', fit: 'perfect' },
    { id: 'item_12', name: 'Brown sandals', category: 'Shoes', subCategory: 'Shoe', photo: 'assets/brown_sandals.jpg', condition: 'clean', fit: 'perfect' },
    { id: 'item_13', name: 'Cream palazzo', category: 'Bottoms', subCategory: 'Pant', photo: 'assets/cream_palazzo.jpg', condition: 'clean', fit: 'loose' },
    { id: 'item_14', name: 'Indigo kurti', category: 'Tops', subCategory: 'Kurti', photo: 'assets/indigo_kurti.jpg', condition: 'dirty', fit: 'perfect' },
    { id: 'item_15', name: 'Terracotta tee', category: 'Tops', subCategory: 'Shirt', photo: 'assets/terracotta_tee.jpg', condition: 'dirty', fit: 'tight' },
    { id: 'item_16', name: 'Tailored blazer', category: 'Tops', subCategory: 'Blazer', photo: 'assets/smart_blazer.jpg', condition: 'clean', fit: 'tight' }
  ];

  // Pre-calculated AI Stylist Curations for "Need an outfit?" alternative cycling
  const STYLIST_OPTIONS = [
    {
      id: 'opt_1',
      title: 'Easy Everyday Contrast',
      caption: 'Breathable navy cotton paired with beige chinos for Chennai 29°C.',
      modelPhoto: 'assets/model_tryon_navy.jpg',
      flatLayPhoto: 'assets/minimal_style.jpg',
      top: { name: 'Navy shirt', photo: 'assets/navy_shirt.jpg' },
      bottom: { name: 'Beige chinos', photo: 'assets/beige_chinos.jpg' },
      footwear: { name: 'White sneakers', photo: 'assets/white_sneakers.jpg' },
      rationale: 'Lightweight cotton prevents heat retention in Chennai humidity. High-contrast navy and beige create a timeless smart-casual balance. We avoided your dark denim because it is marked in laundry.'
    },
    {
      id: 'opt_2',
      title: 'Crisp Linen Tailored',
      caption: 'Clean monochrome tones ideal for indoor AC and meetings.',
      modelPhoto: 'assets/model_tryon_linen.jpg',
      flatLayPhoto: 'assets/office_ready.jpg',
      top: { name: 'White linen shirt', photo: 'assets/white_linen_shirt.jpg' },
      bottom: { name: 'Beige chinos', photo: 'assets/beige_chinos.jpg' },
      footwear: { name: 'Tan loafers', photo: 'assets/tan_loafers.jpg' },
      rationale: 'Relaxed linen airflow tailored with structured beige trousers. Tan loafers pull the earthy palette together. All 3 pieces are 100% clean and ready.'
    },
    {
      id: 'opt_3',
      title: 'Relaxed Urban Minimal',
      caption: 'Comfortable street style with lightweight ease.',
      modelPhoto: 'assets/model_tryon_maroon.jpg',
      flatLayPhoto: 'assets/style_casual.jpg',
      top: { name: 'Maroon top', photo: 'assets/maroon_top.jpg' },
      bottom: { name: 'Dark skirt', photo: 'assets/dark_skirt.jpg' },
      footwear: { name: 'White sneakers', photo: 'assets/white_sneakers.jpg' },
      rationale: 'Deep maroon tone paired with dark pleated skirt. White sneakers add casual athletic contrast for walking comfortably around the city.'
    },
    {
      id: 'opt_4',
      title: 'Refined Modern Heritage',
      caption: 'Elevated silhouette suitable for evening outings and celebrations.',
      modelPhoto: 'assets/model_tryon_kurta.jpg',
      flatLayPhoto: 'assets/traditional_kurta.jpg',
      top: { name: 'Cream kurta', photo: 'assets/olive_kurta.jpg' },
      bottom: { name: 'Cream palazzo', photo: 'assets/cream_palazzo.jpg' },
      footwear: { name: 'Tan loafers', photo: 'assets/tan_loafers.jpg' },
      rationale: 'Breathable ethnic silhouette with contemporary relaxed drape. Perfect for celebrations, dinners, and evening gatherings.'
    }
  ];

  const rawState = {
    currentScreen: 'welcome',
    todayCanvasMode: 'model', // 'model' or 'flat'
    stylistViewMode: 'model', // 'model' or 'flat'
    currentLookIndex: 0,
    currentStylistOptionIndex: 0,
    stylistForm: {
      occasion: 'College',
      vibe: 'Relaxed',
      weather: 'Chennai 29°C'
    },
    builderSelection: {
      top: WARDROBE_ITEMS.find(i => i.id === 'item_1'),
      bottom: WARDROBE_ITEMS.find(i => i.id === 'item_2'),
      shoe: WARDROBE_ITEMS.find(i => i.id === 'item_4'),
      accessory: WARDROBE_ITEMS.find(i => i.id === 'item_10')
    },
    builderCurrentTab: 'Tops',
    activeEditingItemId: null,
    modalCondition: 'clean',
    modalFit: 'perfect',
    wardrobeActiveCategory: 'All',
    activeSwapSlot: 'footwear',
    selectedSwapChoice: {
      name: 'Brown loafers',
      photo: 'assets/tan_loafers.jpg'
    },
    savedBookmarks: new Set(['look_1', 'look_2', 'look_3']),
    currentPlan: 'free',
    selectedPlanPreference: null,
    pendingUpgradePlan: 'pro',
    billingCycle: 'yearly',
    isPremium: false,
    wearHistoryCount: 6
  };

  const state = new Proxy(rawState, {
    set(target, prop, value) {
      target[prop] = value;
      if (typeof window !== 'undefined' && window.woobiStore) {
        window.woobiStore.setState({ [prop]: value });
      }
      return true;
    }
  });

  const PERSISTENCE_KEYS = {
    WARDROBE: 'woobi_wardrobe_v1',
    BOOKMARKS: 'woobi_saved_bookmarks_v1',
    WEAR_HISTORY: 'woobi_wear_history_v1'
  };

  function persistWardrobe() {
    window.WoobiStorageService.save(
      PERSISTENCE_KEYS.WARDROBE,
      WARDROBE_ITEMS
    );
  }

  function persistBookmarks() {
    window.WoobiStorageService.save(
      PERSISTENCE_KEYS.BOOKMARKS,
      Array.from(state.savedBookmarks)
    );
  }

  function persistWearHistory() {
    window.WoobiStorageService.save(
      PERSISTENCE_KEYS.WEAR_HISTORY,
      state.wearHistoryCount
    );
  }

  let savedLooksManager = null;

  function initSavedLooksManager() {
    const savedLooksAPI = window.WoobiStudioFeatures?.savedLooks;

    if (!savedLooksAPI?.createSavedLooksManager) {
      console.error('Saved Looks manager is unavailable');
      return false;
    }

    savedLooksManager = savedLooksAPI.createSavedLooksManager({
      primaryKey: 'woobi_saved_looks_v1',
      legacyKey: 'seren_saved_looks',
      maxLooks: 50,
      autoPersist: true
    });

  state.savedLooks = savedLooksManager.getAllLooks();
  return true;
  }

  function renderSavedLooks() {
  const grid = document.getElementById('savedLooksGrid');

  if (!grid) return;

  grid.replaceChildren();

  const looks = savedLooksManager
    ? savedLooksManager.getAllLooks()
    : [];

  if (!looks.length) {
    const emptyMessage = document.createElement('p');
    emptyMessage.textContent =
      'No saved looks yet. Save a look from the Studio to see it here.';
    emptyMessage.className = 'saved-empty-state';
    grid.appendChild(emptyMessage);
    return;
  }

  looks.forEach(look => {
    const tile = document.createElement('div');
    tile.className = 'saved-look-tile';

    const preview = document.createElement('div');
    preview.className = 'saved-preview-box single-img';

    const img = document.createElement('img');
    const photo = look.outfit?.items?.[0]?.photo;

    img.src =
      typeof photo === 'string' &&
      photo.startsWith('assets/') &&
      !photo.includes('..')
        ? photo
        : 'assets/welcome_hero.jpg';

    img.alt = look.name || 'Saved look';
    img.loading = 'lazy';

    const ribbon = document.createElement('div');
    ribbon.className = 'saved-ribbon-flag';
    ribbon.textContent = '🔖';

    preview.append(img, ribbon);

    const footer = document.createElement('div');
    footer.className = 'saved-tile-footer';

    const name = document.createElement('span');
    name.textContent = look.name || 'Untitled look';

    const removeButton = document.createElement('button');
    removeButton.type = 'button';
    removeButton.className = 'saved-look-remove-btn';
    removeButton.textContent = 'Remove';
    removeButton.setAttribute(
      'aria-label',
      `Remove ${look.name || 'saved look'}`
    );

    removeButton.addEventListener('click', () => {
      if (!savedLooksManager) return;

      const result = savedLooksManager.deleteLook(look.id);

      if (!result.success) {
        showToast(result.error || 'Could not remove saved look.');
        return;
      }

      state.savedLooks = savedLooksManager.getAllLooks();
      renderSavedLooks();
      showToast('Saved look removed.');
    });

    footer.append(name, removeButton);
    tile.append(preview, footer);
    grid.appendChild(tile);
  });
}


  function hydratePersistentState() {
    const storage = window.WoobiStorageService;

    // Restore wardrobe without replacing the original array reference.
    const savedWardrobe = storage.retrieve(
      PERSISTENCE_KEYS.WARDROBE,
      null
    );

    if (
      Array.isArray(savedWardrobe) &&
      savedWardrobe.every(item =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        typeof item.category === 'string'
      )
    ) {
      const normalizedSaved = savedWardrobe.map(item => {
        if (!item.subCategory) {
          if (isShirt(item)) item.subCategory = 'Shirt';
          else if (isPant(item)) item.subCategory = 'Pant';
          else if (isShoe(item)) item.subCategory = 'Shoe';
          else if (isAccessory(item)) item.subCategory = 'Accessory';
        }
        return item;
      });
      WARDROBE_ITEMS.splice(
        0,
        WARDROBE_ITEMS.length,
        ...normalizedSaved
      );
    }

    // Restore bookmarks as a Set.
    const savedBookmarks = storage.retrieve(
      PERSISTENCE_KEYS.BOOKMARKS,
      null
    );

    if (
      Array.isArray(savedBookmarks) &&
      savedBookmarks.every(id => typeof id === 'string')
    ) {
      rawState.savedBookmarks = new Set(savedBookmarks);
    }

    // Restore wear history.
    const savedWearHistory = storage.retrieve(
      PERSISTENCE_KEYS.WEAR_HISTORY,
      null
    );

    if (
      Number.isSafeInteger(savedWearHistory) &&
      savedWearHistory >= 0
    ) {
      rawState.wearHistoryCount = savedWearHistory;
    }
  }

  // =========================================================================
  // 2. SCREEN ROUTER & NAVIGATION
  // =========================================================================
  const _appScreenCache = new Map();
  let _appActiveScreenEl = null;
  let _cachedAppNavTabs = null;

  function getAppScreenElement(screenId) {
    let el = _appScreenCache.get(screenId);
    if (!el) {
      el = document.getElementById(`screen-${screenId}`);
      if (el) _appScreenCache.set(screenId, el);
    }
    return el;
  }

  const _navigationHistory = [];

  function goToScreen(screenId, opts = {}) {
    if (!opts.skipHistory && state.currentScreen && state.currentScreen !== screenId && screenId !== 'welcome' && screenId !== 'signin') {
      if (_navigationHistory.length === 0 || _navigationHistory[_navigationHistory.length - 1] !== state.currentScreen) {
        _navigationHistory.push(state.currentScreen);
        if (_navigationHistory.length > 20) _navigationHistory.shift();
      }
    }

    state.currentScreen = screenId;
    if (typeof window !== 'undefined' && window.navigationRouter) {
      window.navigationRouter.currentScreen = screenId;
    }

    // Update screen selector dropdown if present
    const select = document.getElementById('screenSelect');
    if (select && select.value !== screenId) {
      select.value = screenId;
    }

    // Fast O(1) screen toggle using cached elements
    if (!_appActiveScreenEl) {
      _appActiveScreenEl = document.querySelector('.phone-screen.active');
    }
    const target = getAppScreenElement(screenId);
    if (target) {
      if (_appActiveScreenEl && _appActiveScreenEl !== target) {
        _appActiveScreenEl.classList.remove('active');
      }
      target.classList.add('active');
      _appActiveScreenEl = target;
    } else {
      document.querySelectorAll('.phone-screen').forEach(el => el.classList.remove('active'));
    }

    // 3D Engine Adaptive Lifecycle: Pause Three.js render loop on 2D pages to eliminate lag & reduce CPU/GPU load
    const is3DScreen = (screenId === 'today' || screenId === 'virtual-studio');
    if (window.Studio3D && window.Studio3D.isInitialized && typeof window.Studio3D.setRenderingPaused === 'function') {
      window.Studio3D.setRenderingPaused(!is3DScreen);
    }

    // Persist onboarding completion once user transitions to core app experience
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.toggle('on-screen-signin', screenId === 'signin');
    }
    if (screenId === 'today') {
      try {
        localStorage.setItem('woobi_welcome_seen', 'true');
        localStorage.setItem('woobi_onboarding_completed', 'true');
      } catch (e) {}
    }

    // Specific screen entry triggers
    if (screenId === 'wardrobe') {
      openStudioWardrobe(true);
      return;
    } else if (screenId === 'swap-item') {
      renderSwapGrid(state.activeSwapSlot || 'footwear');
    } else if (screenId === 'ai-stylist') {
      resetStylistQuestionnaire();
      updateStylistWardrobeStats();
    } else if (screenId === 'custom-builder') {
      renderBuilderGrid();
      updateBuilderTray();
    } else if (screenId === 'today-recommendation') {
      if (!_activeDailyRecommendation) {
        const todayStr = new Date().toISOString().slice(0, 10);
        openDailyRecommendation(todayStr);
      }
    } else if (screenId === 'today' || screenId === 'virtual-studio') {
      initVirtualStudio();
    } else if (screenId === 'weekly-planning') {
      renderWeeklyCalendar();
    } else if (screenId === 'profile') {
      updateProfileScreenData();
    } else if (screenId === 'community') {
      renderCommunityFeed(state.communityActiveTab || 'for_you');
    } else if (screenId === 'explore') {
      switchExploreCat(state.exploreActiveCategory || 'tops');
    } else if (screenId === 'premium') {
      updateSubscriptionUI();
      switchPlanView('pro');
      initPlanSwipeGestures();
      const screenPremium = document.getElementById('screen-premium');
      if (screenPremium && screenPremium.scrollTop !== 0) {
        screenPremium.scrollTop = 0;
      }
    }

    // Update Bottom Nav active tab indicator if applicable
    updateBottomNav(screenId);

    // Scroll phone screen container to top and manage screen overflow only when necessary
    const container = document.getElementById('phoneScreenContainer');
    if (container) {
      if (container.scrollTop !== 0) container.scrollTop = 0;
      if (container.classList.contains('premium-mode')) {
        container.classList.remove('premium-mode');
        document.body.classList.remove('premium-mode');
        container.style.overflow = '';
        container.style.overflowY = '';
      }
    }
  }

  function updateBottomNav(screenId) {
    const navMapping = {
      'today': 'today',
      'outfit-details': 'today',
      'swap-item': 'today',
      'outfit-ready': 'today',
      'preparing-outfits': 'today',
      'ai-stylist': 'today',
      'custom-builder': 'today',
      'photo-access': 'today',
      'not-enough-items': 'today',
      'outfit-feedback': 'today',
      'weekly-planning': 'today',
      'virtual-studio': 'today',

      'wardrobe': 'wardrobe',
      'review-item': 'wardrobe',
      'add-wardrobe': 'wardrobe',
      'empty-wardrobe': 'wardrobe',
      'upload-failed': 'wardrobe',
      'crop-photo': 'wardrobe',
      'edit-item': 'wardrobe',

      'saved': 'saved',
      'offline-mode': 'saved',

      'style-hint': 'hint',

      'premium': 'pro',
      'subscription': 'pro',
      'manage-subscription': 'pro',

      'profile': 'profile',
      'wear-history': 'profile',
      'reminders': 'profile',
      'account-privacy': 'profile',
      'help-support': 'profile',
      'delete-account': 'profile',
      'new-password': 'profile'
    };

    const targetTab = navMapping[screenId] || 'today';
    if (!_cachedAppNavTabs || _cachedAppNavTabs.length === 0) {
      _cachedAppNavTabs = Array.from(document.querySelectorAll('.phone-bottom-nav .nav-tab')).map(btn => ({
        btn,
        text: btn.textContent.toLowerCase()
      }));
    }

    for (let i = 0; i < _cachedAppNavTabs.length; i++) {
      const entry = _cachedAppNavTabs[i];
      let isMatch = false;
      if (targetTab === 'pro') {
        isMatch = entry.text.includes('pro') || entry.text.includes('premium');
      } else if (targetTab === 'hint') {
        isMatch = entry.text.includes('hint') || entry.text.includes('style');
      } else {
        isMatch = entry.text.includes(targetTab);
      }
      entry.btn.classList.toggle('active', isMatch);
    }

    // Also update Seren floating pill bar tabs if on today screen
    const serenHint = document.getElementById('serenTabHint');
    const serenPro = document.getElementById('serenTabPro') || document.getElementById('serenTabPremium');
    if (serenHint) serenHint.classList.toggle('active', targetTab === 'hint');
    if (serenPro) serenPro.classList.toggle('active', targetTab === 'pro');
  }

  // =========================================================================
  // AUTHENTICATION & ONBOARDING ROUTING
  // =========================================================================
  function submitSignIn() {
    try {
      localStorage.setItem('woobi_user_registered', 'true');
    } catch (e) {}
    const done = (function() {
      try {
        return localStorage.getItem('woobi_onboarding_completed') === 'true';
      } catch (e) {
        return false;
      }
    })();
    if (done) {
      goToScreen('today');
    } else {
      // First-time user signing in: launch Woobi Red Carpet Enter Page
      if (typeof window.woobiShowRedCarpetIntro === 'function') {
        window.woobiShowRedCarpetIntro(function() {
          goToScreen('today');
        });
      } else {
        goToScreen('welcome');
      }
    }
  }

  function enterWoobi() {
    try {
      localStorage.setItem('woobi_user_registered', 'true');
      localStorage.setItem('woobi_onboarding_completed', 'true');
      localStorage.setItem('woobi_welcome_seen', 'true');
    } catch (e) {}
    goToScreen('today');
  }

  // =========================================================================
  // 3. DAILY OUTFIT CAROUSEL & PREVIEW TOGGLE
  // =========================================================================
  function setTodayCanvasMode(mode) {
    state.todayCanvasMode = mode;
    const btnModel = document.getElementById('btnViewModel');
    const btnFlat = document.getElementById('btnViewFlat');
    const viewMod = document.getElementById('todayModelView');
    const viewQuad = document.getElementById('todayCollageQuad');

    if (mode === 'model') {
      if (btnModel) btnModel.classList.add('active');
      if (btnFlat) btnFlat.classList.remove('active');
      if (viewMod) viewMod.classList.remove('hidden');
      if (viewQuad) viewQuad.classList.add('hidden');
    } else {
      if (btnModel) btnModel.classList.remove('active');
      if (btnFlat) btnFlat.classList.add('active');
      if (viewMod) viewMod.classList.add('hidden');
      if (viewQuad) viewQuad.classList.remove('hidden');
    }
  }

  function cycleLook(direction) {
    state.currentLookIndex = (state.currentLookIndex + direction + LOOKS_DATA.length) % LOOKS_DATA.length;
    renderCurrentLook();
  }

  function renderCurrentLook() {
    const look = LOOKS_DATA[state.currentLookIndex];
    if (!look) return;

    // Today screen elements
    const todayLookName = document.getElementById('todayLookName');
    const lookIndexLabel = document.getElementById('lookIndexLabel');
    if (todayLookName) todayLookName.textContent = look.title;
    if (lookIndexLabel) lookIndexLabel.textContent = `Look ${state.currentLookIndex + 1} of ${LOOKS_DATA.length}`;

    // Model View
    const todayModelImg = document.getElementById('todayModelImg');
    if (todayModelImg) todayModelImg.src = look.modelPhoto;

    // Flat Quad View
    const qTop = document.getElementById('quadImgTop');
    const qBot = document.getElementById('quadImgBot');
    const qShoe = document.getElementById('quadImgShoe');
    const qAcc = document.getElementById('quadImgAcc');
    if (qTop) qTop.src = look.top.photo;
    if (qBot) qBot.src = look.bottom.photo;
    if (qShoe) qShoe.src = look.footwear.photo;
    if (qAcc) qAcc.src = look.accessory.photo;

    // Carousel dots
    const dots = document.querySelectorAll('#carouselDots .dot');
    dots.forEach((dot, idx) => {
      dot.classList.toggle('active', idx === state.currentLookIndex);
    });

    // Outfit details screen sync
    const detTitle = document.getElementById('detailsOutfitTitle');
    const detCaption = document.getElementById('detailsCaptionText');
    if (detTitle) detTitle.textContent = look.title;
    if (detCaption) detCaption.textContent = look.caption;

    const dTop = document.getElementById('detImgTop');
    const dBot = document.getElementById('detImgBot');
    const dShoe = document.getElementById('detImgShoe');
    const dAcc = document.getElementById('detImgAcc');
    if (dTop) dTop.src = look.top.photo;
    if (dBot) dBot.src = look.bottom.photo;
    if (dShoe) dShoe.src = look.footwear.photo;
    if (dAcc) dAcc.src = look.accessory.photo;

    const rowTop = document.getElementById('rowThumbTop');
    const rowNameTop = document.getElementById('rowNameTop');
    const rowBot = document.getElementById('rowThumbBot');
    const rowNameBot = document.getElementById('rowNameBot');
    const rowShoe = document.getElementById('rowThumbShoe');
    const rowNameShoe = document.getElementById('rowNameShoe');

    if (rowTop) rowTop.src = look.top.photo;
    if (rowNameTop) rowNameTop.textContent = look.top.name;
    if (rowBot) rowBot.src = look.bottom.photo;
    if (rowNameBot) rowNameBot.textContent = look.bottom.name;
    if (rowShoe) rowShoe.src = look.footwear.photo;
    if (rowNameShoe) rowNameShoe.textContent = look.footwear.name;

    // Outfit ready screen sync
    const rTop = document.getElementById('readyImgTop');
    const rBot = document.getElementById('readyImgBot');
    const rShoe = document.getElementById('readyImgShoe');
    const rAcc = document.getElementById('readyImgAcc');
    if (rTop) rTop.src = look.top.photo;
    if (rBot) rBot.src = look.bottom.photo;
    if (rShoe) rShoe.src = look.footwear.photo;
    if (rAcc) rAcc.src = look.accessory.photo;

    // Daily Drawer Recommendation Card Mount
    const mount = document.getElementById('todayOutfitCardMount');
    if (mount) {
      mount.innerHTML = `
        <div class="rec-outfit-preview-card">
          <div class="rec-card-top-row">
            <span class="rec-look-title">${look.title}</span>
            <span class="rec-look-tag">Look ${state.currentLookIndex + 1} of ${LOOKS_DATA.length}</span>
          </div>
          <p class="rec-look-caption">${look.caption}</p>
          <div class="outfit-board-card" style="margin-bottom: 12px;">
            <div class="quad-item top-left"><img src="${look.top.photo}" alt="${look.top.name}"></div>
            <div class="quad-item top-right"><img src="${look.bottom.photo}" alt="${look.bottom.name}"></div>
            <div class="quad-item bot-left"><img src="${look.footwear.photo}" alt="${look.footwear.name}"></div>
            <div class="quad-item bot-right"><img src="${look.accessory.photo}" alt="${look.accessory.name}"></div>
          </div>
          <div class="rec-card-actions">
            <button class="btn-camera-upload" onclick="app.triggerOutfitPhotoUpload()" title="Upload outfit photo to increase streak">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                <circle cx="12" cy="13" r="4"/>
              </svg>
              <span>Upload Today's Outfit (+1 🔥)</span>
            </button>
            <button class="btn-outline-white" onclick="app.goToScreen('outfit-details'); app.serenToggleDailyLooks(false);">
              View Look Details & Swap Pieces
            </button>
          </div>
        </div>
      `;
    }
  }

  function setTodayOccasion(occ, btn) {
    document.querySelectorAll('#todayOccasionGroup .pill-chip').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    if (occ === 'Office') {
      state.currentLookIndex = 1;
    } else if (occ === 'Casual') {
      state.currentLookIndex = 2;
    } else {
      state.currentLookIndex = 0;
    }
    renderCurrentLook();
    showToast(`Styling looks for ${occ} in Chennai`);
  }

  // =========================================================================
  // 4. AI STYLIST FLOW ("NEED AN OUTFIT?" WITH ALTERNATIVE CYCLE)
  // =========================================================================
  function selectStylistOption(field, value, btn) {
    state.stylistForm[field] = value;
    const parent = btn.parentElement;
    if (parent) {
      parent.querySelectorAll('.pill-chip').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    }
  }

  function updateStylistWardrobeStats() {
    const cleanItems = WARDROBE_ITEMS.filter(i => i.condition === 'clean');
    const dirtyItems = WARDROBE_ITEMS.filter(i => i.condition === 'dirty');

    const cleanEl = document.getElementById('stylistCleanCount');
    const dirtyEl = document.getElementById('stylistDirtyCount');
    if (cleanEl) cleanEl.textContent = cleanItems.length;
    if (dirtyEl) dirtyEl.textContent = dirtyItems.length;
  }

  function resetStylistQuestionnaire() {
    const qView = document.getElementById('stylistQuestionnaireView');
    const aView = document.getElementById('stylistAnalyzingView');
    const rView = document.getElementById('stylistResultView');

    if (qView) qView.classList.remove('hidden');
    if (aView) aView.classList.add('hidden');
    if (rView) rView.classList.add('hidden');
    state.currentStylistOptionIndex = 0;
  }

  function updateAIStep(stepNum, status) {
    const el = document.getElementById(`aiStep${stepNum}`);
    if (!el) return;
    el.classList.remove('pending', 'current', 'completed');
    el.classList.add(status);
    const bullet = el.querySelector('.step-bullet');
    if (bullet) {
      bullet.textContent = (status === 'completed') ? '✓' : stepNum;
    }
  }

  function setAIProgress(percent) {
    const bar = document.getElementById('aiProgressBar');
    if (bar) bar.style.width = `${percent}%`;
  }

  function synthesizeAIOutfit(isRegen = false) {
    const occasion = state.stylistForm.occasion || 'College';
    const vibe = state.stylistForm.vibe || 'Relaxed';
    const weather = state.stylistForm.weather || 'Chennai 29°C';

    const qView = document.getElementById('stylistQuestionnaireView');
    const aView = document.getElementById('stylistAnalyzingView');
    const rView = document.getElementById('stylistResultView');

    if (qView) qView.classList.add('hidden');
    if (rView) rView.classList.add('hidden');
    if (aView) aView.classList.remove('hidden');

    const occasionTag = document.getElementById('aiPromptOccasionTag');
    if (occasionTag) occasionTag.textContent = occasion;

    // Reset stages to Step 1 active
    setAIProgress(22);
    updateAIStep(1, 'current');
    updateAIStep(2, 'pending');
    updateAIStep(3, 'pending');
    updateAIStep(4, 'pending');

    // Filter clean wardrobe items
    const cleanTops = WARDROBE_ITEMS.filter(i => (i.category === 'Tops' || isShirt(i)) && i.condition === 'clean');
    const cleanBottoms = WARDROBE_ITEMS.filter(i => (i.category === 'Bottoms' || isPant(i)) && i.condition === 'clean');
    const cleanShoes = WARDROBE_ITEMS.filter(i => (i.category === 'Shoes' || isShoe(i)) && i.condition === 'clean');

    // Select pieces tailored to occasion & vibe
    let top, bottom, footwear, localFallback, flatLay;

    if (occasion === 'Office' || vibe === 'Sharp') {
      top = cleanTops.find(i => i.name.includes('linen') || i.name.includes('blazer')) || cleanTops[0];
      bottom = cleanBottoms.find(i => i.name.includes('chinos') || i.name.includes('trousers')) || cleanBottoms[0];
      footwear = cleanShoes.find(i => i.name.includes('loafers')) || cleanShoes[0];
      localFallback = 'assets/model_tryon_linen.jpg';
      flatLay = 'assets/office_ready.jpg';
    } else if (occasion === 'Festive') {
      top = cleanTops.find(i => i.name.includes('kurta') || i.name.includes('kurti')) || cleanTops[0];
      bottom = cleanBottoms.find(i => i.name.includes('palazzo') || i.name.includes('chinos')) || cleanBottoms[0];
      footwear = cleanShoes.find(i => i.name.includes('loafers') || i.name.includes('sandals')) || cleanShoes[0];
      localFallback = 'assets/model_tryon_kurta.jpg';
      flatLay = 'assets/traditional_kurta.jpg';
    } else if (occasion === 'Date' || vibe === 'Minimal') {
      top = cleanTops.find(i => i.name.includes('Maroon') || i.name.includes('Navy')) || cleanTops[0];
      bottom = cleanBottoms.find(i => i.name.includes('skirt') || i.name.includes('chinos')) || cleanBottoms[0];
      footwear = cleanShoes.find(i => i.name.includes('sneakers') || i.name.includes('loafers')) || cleanShoes[0];
      localFallback = 'assets/model_tryon_maroon.jpg';
      flatLay = 'assets/style_casual.jpg';
    } else {
      // College or Casual
      top = cleanTops.find(i => i.name.includes('Navy') || i.name.includes('tee')) || cleanTops[0];
      bottom = cleanBottoms.find(i => i.name.includes('chinos') || i.name.includes('denim')) || cleanBottoms[0];
      footwear = cleanShoes.find(i => i.name.includes('sneakers') || i.name.includes('trainers')) || cleanShoes[0];
      localFallback = 'assets/model_tryon_navy.jpg';
      flatLay = 'assets/minimal_style.jpg';
    }

    // Dynamic Generative AI Prompt & unique seed
    const seed = Math.floor(Math.random() * 899999) + 100000;
    const aiPrompt = `Full-length head-to-toe editorial fashion photograph of an attractive Indian model standing in a modern architectural aesthetic setting for ${occasion}. Wearing ${top.name}, ${bottom.name}, and ${footwear.name} clearly visible on feet touching floor. Full body head down to shoes visible, natural soft editorial lighting, 8k resolution, elegant lookbook styling.`;
    const aiImageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(aiPrompt)}?width=768&height=1024&nologo=true&seed=${seed}&model=flux`;

    // Preload image in background
    let finalModelUrl = aiImageUrl;
    const preloadImg = new Image();
    preloadImg.onload = () => {
      finalModelUrl = aiImageUrl;
    };
    preloadImg.onerror = () => {
      finalModelUrl = localFallback;
    };
    preloadImg.src = aiImageUrl;

    // Timeline Animation Stages
    setTimeout(() => {
      updateAIStep(1, 'completed');
      updateAIStep(2, 'current');
      setAIProgress(48);
    }, 600);

    setTimeout(() => {
      updateAIStep(2, 'completed');
      updateAIStep(3, 'current');
      setAIProgress(74);
    }, 1300);

    setTimeout(() => {
      updateAIStep(3, 'completed');
      updateAIStep(4, 'current');
      setAIProgress(94);
    }, 2000);

    setTimeout(() => {
      updateAIStep(4, 'completed');
      setAIProgress(100);

      // Create new AI Curation object
      const aiCuration = {
        id: `ai_gen_${Date.now()}`,
        isAIGenerated: true,
        title: `${vibe} ${occasion} Contrast`,
        caption: `Algorithmically styled for ${occasion} in ${weather}`,
        modelPhoto: finalModelUrl,
        flatLayPhoto: flatLay,
        top: { name: top.name, photo: top.photo },
        bottom: { name: bottom.name, photo: bottom.photo },
        footwear: { name: footwear.name, photo: footwear.photo },
        rationale: `Neural Stylist harmonized your clean ${top.name} with ${bottom.name} and ${footwear.name} for ${weather} humidity control. Color contrast optimized for a ${vibe.toLowerCase()} silhouette.`
      };

      // Set as the primary option
      STYLIST_OPTIONS[0] = aiCuration;
      state.currentStylistOptionIndex = 0;

      if (aView) aView.classList.add('hidden');
      if (rView) rView.classList.remove('hidden');

      renderStylistOption(0);
      showToast(isRegen ? '⚡ AI synthesized a fresh variation!' : '✨ AI synthesized your full-body look on model!');
    }, 2600);
  }

  function generateStylistOutfit() {
    synthesizeAIOutfit(false);
  }

  function regenerateAIOutfit() {
    synthesizeAIOutfit(true);
  }

  function cycleStylistOption() {
    // Advances to next look in circular fashion
    state.currentStylistOptionIndex = (state.currentStylistOptionIndex + 1) % STYLIST_OPTIONS.length;
    renderStylistOption(state.currentStylistOptionIndex);
    showToast(`Loaded Alternative Look ${state.currentStylistOptionIndex + 1} of ${STYLIST_OPTIONS.length}`);
  }

  function setStylistViewMode(mode) {
    state.stylistViewMode = mode;
    const btnM = document.getElementById('stylistBtnModel');
    const btnF = document.getElementById('stylistBtnFlat');
    if (btnM) btnM.classList.toggle('active', mode === 'model');
    if (btnF) btnF.classList.toggle('active', mode === 'flat');
    renderStylistOption(state.currentStylistOptionIndex);
  }

  function renderStylistOption(index) {
    const opt = STYLIST_OPTIONS[index];
    if (!opt) return;

    const titleEl = document.getElementById('stylistLookTitle');
    const capEl = document.getElementById('stylistLookCaption');
    const modelEl = document.getElementById('stylistResultModelImg');
    const tagEl = document.getElementById('stylistModelTagText');
    const aiBadge = document.getElementById('stylistAiBadge');

    if (titleEl) titleEl.textContent = opt.title;
    if (capEl) capEl.textContent = opt.caption;

    if (aiBadge) {
      if (opt.isAIGenerated) {
        aiBadge.style.display = 'inline-block';
        aiBadge.textContent = '🤖 Real-time AI Generated';
      } else {
        aiBadge.style.display = 'inline-block';
        aiBadge.textContent = '✨ Curated Classic';
      }
    }

    if (modelEl) {
      if (state.stylistViewMode === 'flat' && opt.flatLayPhoto) {
        modelEl.src = opt.flatLayPhoto;
        if (tagEl) tagEl.innerHTML = '<span>👔</span> Studio Flat-Lay';
      } else {
        modelEl.src = opt.modelPhoto;
        if (tagEl) tagEl.innerHTML = opt.isAIGenerated ? '<span>✨</span> AI Generated Look' : '<span>👤</span> Styled on model (Full Look)';
      }
    }

    const tTop = document.getElementById('stylistThumbTop');
    const nTop = document.getElementById('stylistNameTop');
    const tBot = document.getElementById('stylistThumbBot');
    const nBot = document.getElementById('stylistNameBot');
    const tShoe = document.getElementById('stylistThumbShoe');
    const nShoe = document.getElementById('stylistNameShoe');

    if (tTop) tTop.src = opt.top.photo;
    if (nTop) nTop.textContent = opt.top.name;
    if (tBot) tBot.src = opt.bottom.photo;
    if (nBot) nBot.textContent = opt.bottom.name;
    if (tShoe) tShoe.src = opt.footwear.photo;
    if (nShoe) nShoe.textContent = opt.footwear.name;

    const ratEl = document.getElementById('stylistRationaleText');
    if (ratEl) ratEl.textContent = opt.rationale;

    const hintEl = document.getElementById('stylistOptionHint');
    if (hintEl) hintEl.textContent = `Showing Option ${index + 1} of ${STYLIST_OPTIONS.length} · Tap to cycle alternatives`;
  }

  function confirmStylistOutfit() {
    const opt = STYLIST_OPTIONS[state.currentStylistOptionIndex];
    if (opt) {
      // Sync to Ready Screen
      const rTop = document.getElementById('readyImgTop');
      const rBot = document.getElementById('readyImgBot');
      const rShoe = document.getElementById('readyImgShoe');
      if (rTop) rTop.src = opt.top.photo;
      if (rBot) rBot.src = opt.bottom.photo;
      if (rShoe) rShoe.src = opt.footwear.photo;
    }
    showToast('✓ Outfit selected! Marked as planned for today.');
    goToScreen('outfit-ready');
  }

  // =========================================================================
  // 4B. SÉRÉN AI FASHION CHATBOT (DOMAIN REASONING & WARDROBE CONTEXT)
  // =========================================================================
  let _activeStylistTab = 'engine';

  function switchStylistTab(tab) {
    _activeStylistTab = tab;
    const btnEngine = document.getElementById('tabBtnStylistEngine');
    const btnChat = document.getElementById('tabBtnStylistChat');
    const qView = document.getElementById('stylistQuestionnaireView');
    const aView = document.getElementById('stylistAnalyzingView');
    const rView = document.getElementById('stylistResultView');
    const cView = document.getElementById('stylistChatView');

    if (btnEngine) btnEngine.classList.toggle('active', tab === 'engine');
    if (btnChat) btnChat.classList.toggle('active', tab === 'chat');

    if (tab === 'engine') {
      if (cView) cView.classList.add('hidden');
      if (rView && !rView.classList.contains('hidden')) {
        // keep result view visible
      } else if (aView && !aView.classList.contains('hidden')) {
        // keep analyzing view
      } else if (qView) {
        qView.classList.remove('hidden');
      }
    } else {
      if (qView) qView.classList.add('hidden');
      if (aView) aView.classList.add('hidden');
      if (rView) rView.classList.add('hidden');
      if (cView) {
        cView.classList.remove('hidden');
        const input = document.getElementById('serenChatInput');
        if (input) setTimeout(() => input.focus(), 100);
      }
    }
  }

  function sendSerenChatMessage(text) {
    const input = document.getElementById('serenChatInput');
    if (input) input.value = text;
    handleSerenChatSubmit();
  }

  function handleSerenChatSubmit() {
    const input = document.getElementById('serenChatInput');
    const container = document.getElementById('serenChatMessages');
    if (!input || !container) return;

    const userText = input.value.trim();
    if (!userText) return;
    input.value = '';

    // 1. Render User Message
    const userMsg = document.createElement('div');
    userMsg.className = 'seren-chat-msg user';
    userMsg.innerHTML = `
      <div class="seren-avatar-mini">👤</div>
      <div class="seren-bubble"><p>${escapeHtml(userText)}</p></div>
    `;
    container.appendChild(userMsg);
    container.scrollTop = container.scrollHeight;

    // 2. Telemetry & Live Wardrobe Context Gathering
    const cleanItems = WARDROBE_ITEMS.filter(i => i.condition === 'clean');
    const cleanTops = cleanItems.filter(isShirt);
    const cleanBottoms = cleanItems.filter(isPant);
    const cleanShoes = cleanItems.filter(isShoe);

    const q = userText.toLowerCase();

    // 3. AI Reasoning & Response Formulation
    setTimeout(() => {
      let botHtml = '';

      if (q.includes('navy') || q.includes('shirt') || q.includes('stripe')) {
        const topItem = cleanTops.find(t => t.name.toLowerCase().includes('navy') || t.name.toLowerCase().includes('shirt')) || cleanTops[0] || { id: 'navy_shirt', name: 'Navy shirt', photo: 'assets/navy_shirt.jpg' };
        const botItem = cleanBottoms.find(b => b.name.toLowerCase().includes('chino') || b.name.toLowerCase().includes('beige')) || cleanBottoms[0] || { id: 'taupe_wide', name: 'Taupe wide chinos', photo: 'assets/beige_chinos.jpg' };
        const shoeItem = cleanShoes[0] || { id: 'sneakers', name: 'White sneakers', photo: 'assets/white_sneakers.jpg' };

        botHtml = `
          <p>Your <strong>${topItem.name}</strong> has a versatile micro-structure and deep chromatic saturation.</p>
          <p>I recommend pairing it with <strong>${botItem.name}</strong> for a clean 4.2:1 tonal contrast ratio, finished with minimalist footwear.</p>
          <div class="seren-chat-card">
            <div class="seren-chat-card-top">
              <img src="${topItem.photo || 'assets/navy_shirt.jpg'}" alt="${topItem.name}" onerror="this.src='assets/navy_shirt.jpg'">
              <div class="seren-chat-card-info">
                <span class="seren-chat-card-title">${topItem.name} + ${botItem.name}</span>
                <span class="seren-chat-card-sub">97% Engine Harmony Synergy</span>
              </div>
            </div>
            <div class="seren-chat-card-actions">
              <button type="button" class="seren-chat-card-btn primary" onclick="app.tryOnSpecificOutfit('${topItem.id}', '${botItem.id}', '${shoeItem.id}')">
                ✨ Try on Mannequin
              </button>
              <button type="button" class="seren-chat-card-btn secondary" onclick="app.openCustomBuilderWithOutfit('${topItem.id}', '${botItem.id}', '${shoeItem.id}')">
                🛠️ Customize
              </button>
            </div>
          </div>
        `;
      } else if (q.includes('date') || q.includes('dinner') || q.includes('evening') || q.includes('party')) {
        const topItem = cleanTops[0] || { id: 'navy_shirt', name: 'Navy shirt', photo: 'assets/navy_shirt.jpg' };
        const botItem = cleanBottoms.find(b => b.name.toLowerCase().includes('denim') || b.name.toLowerCase().includes('dark')) || cleanBottoms[0] || { id: 'taupe_wide', name: 'Dark denim jeans', photo: 'assets/beige_chinos.jpg' };
        const shoeItem = cleanShoes[0] || { id: 'sneakers', name: 'Clean leather sneakers', photo: 'assets/white_sneakers.jpg' };

        botHtml = `
          <p>For an intimate evening setting, the key is <strong>subtle textural contrast</strong> rather than loud patterns.</p>
          <p>I've curated a relaxed, refined evening silhouette using your clean pieces:</p>
          <div class="seren-chat-card">
            <div class="seren-chat-card-top">
              <img src="${topItem.photo || 'assets/navy_shirt.jpg'}" alt="${topItem.name}" onerror="this.src='assets/navy_shirt.jpg'">
              <div class="seren-chat-card-info">
                <span class="seren-chat-card-title">Evening Refined Silhouette</span>
                <span class="seren-chat-card-sub">${topItem.name} · ${botItem.name}</span>
              </div>
            </div>
            <div class="seren-chat-card-actions">
              <button type="button" class="seren-chat-card-btn primary" onclick="app.tryOnSpecificOutfit('${topItem.id}', '${botItem.id}', '${shoeItem.id}')">
                ✨ Equip on Mannequin
              </button>
              <button type="button" class="seren-chat-card-btn secondary" onclick="app.likeRecommendedOutfit('date_look')">
                ❤️ Like
              </button>
            </div>
          </div>
        `;
      } else if (q.includes('clean') || q.includes('laundry') || q.includes('how many')) {
        const dirtyItems = WARDROBE_ITEMS.filter(i => i.condition === 'dirty');
        botHtml = `
          <p>You have <strong>${cleanItems.length} items clean and ready</strong> to wear today (${cleanTops.length} tops, ${cleanBottoms.length} bottoms, ${cleanShoes.length} pairs of shoes).</p>
          <p>${dirtyItems.length > 0 ? `🧺 There are <strong>${dirtyItems.length} items in your laundry basket</strong> that I have excluded from daily recommendations.` : '✨ All your clothes are clean and ready to style!'}</p>
        `;
      } else if (q.includes('college') || q.includes('casual') || q.includes('comfortable')) {
        const topItem = cleanTops.find(t => t.name.toLowerCase().includes('tee') || t.name.toLowerCase().includes('kurta') || t.name.toLowerCase().includes('shirt')) || cleanTops[0];
        const botItem = cleanBottoms.find(b => b.name.toLowerCase().includes('chino') || b.name.toLowerCase().includes('cargo')) || cleanBottoms[0];
        const shoeItem = cleanShoes[0];

        botHtml = `
          <p>For college comfort, go for <strong>breathable cotton</strong> with effortless proportions.</p>
          <p>Here is an easy everyday pairing that stays crisp throughout long lectures:</p>
          <div class="seren-chat-card">
            <div class="seren-chat-card-top">
              <img src="${topItem ? topItem.photo : 'assets/navy_shirt.jpg'}" alt="College Look" onerror="this.src='assets/navy_shirt.jpg'">
              <div class="seren-chat-card-info">
                <span class="seren-chat-card-title">College Easy Flow</span>
                <span class="seren-chat-card-sub">Breathable · 95% Synergy</span>
              </div>
            </div>
            <div class="seren-chat-card-actions">
              <button type="button" class="seren-chat-card-btn primary" onclick="app.tryOnSpecificOutfit('${topItem?.id}', '${botItem?.id}', '${shoeItem?.id}')">
                ✨ Try on Mannequin
              </button>
            </div>
          </div>
        `;
      } else {
        botHtml = `
          <p>I analyze your digital wardrobe across <strong>10 fashion dimensions</strong>: tonal color ratio, formality coherence, fabric texture synergy, and occasion balance.</p>
          <p>You can ask me to style any specific shirt or trouser, recommend an outfit for any occasion, or tap <strong>Outfit Studio</strong> to generate a complete look!</p>
        `;
      }

      const botMsg = document.createElement('div');
      botMsg.className = 'seren-chat-msg bot';
      botMsg.innerHTML = `
        <div class="seren-avatar-mini">✨</div>
        <div class="seren-bubble">${botHtml}</div>
      `;
      container.appendChild(botMsg);
      container.scrollTop = container.scrollHeight;
    }, 450);
  }

  // =========================================================================
  // 5. CUSTOM OUTFIT BUILDER ("MAKE YOUR OWN OUTFIT")
  // =========================================================================
  function setBuilderTab(tabName, btn) {
    state.builderCurrentTab = tabName;
    if (btn) {
      const parent = btn.parentElement;
      if (parent) {
        parent.querySelectorAll('.cat-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      }
    }
    renderBuilderGrid();
  }

  function renderBuilderGrid() {
    const container = document.getElementById('builderItemsGrid');
    if (!container) return;

    const items = WARDROBE_ITEMS.filter(item => {
      if (state.builderCurrentTab === 'Tops' || state.builderCurrentTab === 'Shirts') return isShirt(item) || item.category === 'Tops';
      if (state.builderCurrentTab === 'Bottoms' || state.builderCurrentTab === 'Pants') return isPant(item) || item.category === 'Bottoms';
      if (state.builderCurrentTab === 'Shoes') return isShoe(item) || item.category === 'Shoes';
      if (state.builderCurrentTab === 'Accessories') return isAccessory(item) || item.category === 'Accessories';
      return true;
    });

    container.innerHTML = '';
    items.forEach(item => {
      const card = document.createElement('div');
      const isSelected = isItemSelectedInBuilder(item);
      const isDirty = item.condition === 'dirty';

      card.className = `builder-item-card ${isSelected ? 'selected' : ''} ${isDirty ? 'dirty' : ''}`;
      card.onclick = () => selectBuilderItem(item);

      const statusBadge = isDirty
        ? '<span class="badge-status dirty">🧺 In Laundry</span>'
        : '<span class="badge-status clean">✨ Clean</span>';

      const fitBadge = item.fit === 'tight'
        ? '<span class="badge-fit tight">Small</span>'
        : item.fit === 'loose'
          ? '<span class="badge-fit loose">Loose</span>'
          : '<span class="badge-fit">Fit</span>';

      card.innerHTML = `
        <div class="builder-item-thumb">
          <img src="${item.photo}" alt="${item.name}">
        </div>
        <div class="builder-item-name">${item.name}</div>
        <div class="builder-item-badge-row">
          ${statusBadge}
          ${fitBadge}
        </div>
      `;
      container.appendChild(card);
    });
  }

  function isItemSelectedInBuilder(item) {
    if ((isShirt(item) || item.category === 'Tops') && state.builderSelection.top?.id === item.id) return true;
    if ((isPant(item) || item.category === 'Bottoms') && state.builderSelection.bottom?.id === item.id) return true;
    if ((isShoe(item) || item.category === 'Shoes') && state.builderSelection.shoe?.id === item.id) return true;
    if ((isAccessory(item) || item.category === 'Accessories') && state.builderSelection.accessory?.id === item.id) return true;
    return false;
  }

  function selectBuilderItem(item) {
    if (isShirt(item) || item.category === 'Tops') state.builderSelection.top = item;
    if (isPant(item) || item.category === 'Bottoms') state.builderSelection.bottom = item;
    if (isShoe(item) || item.category === 'Shoes') state.builderSelection.shoe = item;
    if (isAccessory(item) || item.category === 'Accessories') state.builderSelection.accessory = item;

    if (item.condition === 'dirty') {
      showToast(`⚠️ Note: ${item.name} is in laundry, but we will still preview it!`);
    } else {
      showToast(`Added ${item.name} to look`);
    }

    renderBuilderGrid();
    updateBuilderTray();
  }

  function updateBuilderTray() {
    const tTop = document.getElementById('trayThumbTop');
    const lTop = document.getElementById('trayLabelTop');
    const tBot = document.getElementById('trayThumbBot');
    const lBot = document.getElementById('trayLabelBot');
    const tShoe = document.getElementById('trayThumbShoe');
    const lShoe = document.getElementById('trayLabelShoe');

    if (state.builderSelection.top) {
      if (tTop) tTop.src = state.builderSelection.top.photo;
      if (lTop) lTop.textContent = state.builderSelection.top.name;
    }
    if (state.builderSelection.bottom) {
      if (tBot) tBot.src = state.builderSelection.bottom.photo;
      if (lBot) lBot.textContent = state.builderSelection.bottom.name;
    }
    if (state.builderSelection.shoe) {
      if (tShoe) tShoe.src = state.builderSelection.shoe.photo;
      if (lShoe) lShoe.textContent = state.builderSelection.shoe.name;
    }
  }

  function resetBuilderSelections() {
    state.builderSelection = {
      top: WARDROBE_ITEMS[0],
      bottom: WARDROBE_ITEMS[1],
      shoe: WARDROBE_ITEMS[3],
      accessory: WARDROBE_ITEMS[9]
    };
    renderBuilderGrid();
    updateBuilderTray();
    showToast('Reset curated selections');
  }

  function previewCustomOutfitOnModel() {
    const selView = document.getElementById('builderSelectionView');
    const preView = document.getElementById('builderModelPreviewView');

    if (selView) selView.classList.add('hidden');
    if (preView) preView.classList.remove('hidden');

    // Dynamic model tryon mapping based on selections
    const modelImg = document.getElementById('builderPreviewModelImg');
    const topId = state.builderSelection.top?.id;
    if (modelImg) {
      if (topId === 'item_1') {
        modelImg.src = 'assets/model_tryon_navy.jpg'; // Navy shirt look
      } else if (topId === 'item_7') {
        modelImg.src = 'assets/model_tryon_linen.jpg'; // White linen look
      } else if (topId === 'item_3') {
        modelImg.src = 'assets/model_tryon_kurta.jpg'; // Kurta look
      } else if (topId === 'item_5') {
        modelImg.src = 'assets/model_tryon_maroon.jpg'; // Maroon look
      } else {
        modelImg.src = 'assets/model_tryon_navy.jpg';
      }
    }

    const cTop = document.getElementById('customThumbTop');
    const nTop = document.getElementById('customNameTop');
    const cBot = document.getElementById('customThumbBot');
    const nBot = document.getElementById('customNameBot');
    const cShoe = document.getElementById('customThumbShoe');
    const nShoe = document.getElementById('customNameShoe');

    if (cTop && state.builderSelection.top) cTop.src = state.builderSelection.top.photo;
    if (nTop && state.builderSelection.top) nTop.textContent = state.builderSelection.top.name;
    if (cBot && state.builderSelection.bottom) cBot.src = state.builderSelection.bottom.photo;
    if (nBot && state.builderSelection.bottom) nBot.textContent = state.builderSelection.bottom.name;
    if (cShoe && state.builderSelection.shoe) cShoe.src = state.builderSelection.shoe.photo;
    if (nShoe && state.builderSelection.shoe) nShoe.textContent = state.builderSelection.shoe.name;

    showToast('✨ Rendered custom outfit on model');
  }

  function backToBuilderSelection() {
    const selView = document.getElementById('builderSelectionView');
    const preView = document.getElementById('builderModelPreviewView');
    if (selView) selView.classList.remove('hidden');
    if (preView) preView.classList.add('hidden');
  }

  function confirmCustomOutfit() {
    const rTop = document.getElementById('readyImgTop');
    const rBot = document.getElementById('readyImgBot');
    const rShoe = document.getElementById('readyImgShoe');
    if (rTop && state.builderSelection.top) rTop.src = state.builderSelection.top.photo;
    if (rBot && state.builderSelection.bottom) rBot.src = state.builderSelection.bottom.photo;
    if (rShoe && state.builderSelection.shoe) rShoe.src = state.builderSelection.shoe.photo;

    showToast('✓ Custom outfit ready to wear!');
    goToScreen('outfit-ready');
  }

  // =========================================================================
  // 6. WARDROBE CATEGORY NORMALIZATION, ITEM CLASSIFIER & GRID MANAGEMENT
  // =========================================================================
  let _wSelectedGarment = null;
  let _wIsDragging = false;

  function isShoe(item) {
    if (!item) return false;
    const cat = (item.category || '').toLowerCase();
    const sub = (item.subCategory || '').toLowerCase();
    const name = (item.name || '').toLowerCase();
    return (
      cat === 'shoes' || cat === 'shoe' || cat === 'footwear' ||
      sub === 'shoe' || sub === 'shoes' || sub === 'footwear' ||
      name.includes('sneaker') || name.includes('loafer') ||
      name.includes('trainer') || name.includes('sandal') ||
      name.includes('boot') || name.includes('shoe') || name.includes('slides')
    );
  }

  function isAccessory(item) {
    if (!item) return false;
    const cat = (item.category || '').toLowerCase();
    const sub = (item.subCategory || '').toLowerCase();
    const name = (item.name || '').toLowerCase();
    return (
      cat === 'accessories' || cat === 'accessory' ||
      sub === 'accessory' || sub === 'accessories' ||
      name.includes('watch') || name.includes('belt') ||
      name.includes('bag') || name.includes('sunglass') ||
      name.includes('hat') || name.includes('cap') ||
      name.includes('scarf') || name.includes('jewelry') ||
      name.includes('wallet')
    );
  }

  function isPant(item) {
    if (!item) return false;
    if (isShoe(item) || isAccessory(item)) return false;
    const cat = (item.category || '').toLowerCase();
    const sub = (item.subCategory || '').toLowerCase();
    const name = (item.name || '').toLowerCase();
    return (
      cat === 'bottoms' || cat === 'bottom' || cat === 'pants' || cat === 'pant' || cat === 'trousers' ||
      sub === 'pant' || sub === 'pants' || sub === 'bottoms' || sub === 'trousers' || sub === 'skirt' ||
      name.includes('chino') || name.includes('trouser') || name.includes('pant') ||
      name.includes('denim') || name.includes('jean') || name.includes('palazzo') ||
      name.includes('skirt') || name.includes('short') || name.includes('slacks') ||
      name.includes('bottom')
    );
  }

  function isShirt(item) {
    if (!item) return false;
    if (isPant(item) || isShoe(item) || isAccessory(item)) return false;
    const cat = (item.category || '').toLowerCase();
    const sub = (item.subCategory || '').toLowerCase();
    const name = (item.name || '').toLowerCase();

    // Exclude heavier outerwear (blazers/jackets/coats) from shirts
    if (name.includes('blazer') || name.includes('coat') || name.includes('jacket')) {
      return false;
    }

    return (
      cat === 'shirts' || cat === 'shirt' || cat === 'tops' || cat === 'top' ||
      sub === 'shirt' || sub === 'shirts' || sub === 'top' || sub === 'kurta' || sub === 'kurti' ||
      name.includes('shirt') || name.includes('tee') || name.includes('t-shirt') ||
      name.includes('oxford') || name.includes('linen') || name.includes('kurta') ||
      name.includes('kurti') || name.includes('polo') || name.includes('top')
    );
  }

  function getItemCategoryMeta(item) {
    if (isShirt(item)) return { group: 'Shirts', icon: '👕', label: 'Shirt' };
    if (isPant(item)) {
      const n = (item.name || '').toLowerCase();
      const lbl = n.includes('skirt') ? 'Skirt' : (n.includes('trouser') || n.includes('chino') ? 'Trousers' : (n.includes('denim') || n.includes('jean') ? 'Jeans' : 'Pants'));
      return { group: 'Pants', icon: '👖', label: lbl };
    }
    if (isShoe(item)) {
      const n = (item.name || '').toLowerCase();
      const lbl = n.includes('sneaker') ? 'Sneakers' : (n.includes('loafer') ? 'Loafers' : (n.includes('sandal') ? 'Sandals' : 'Shoes'));
      return { group: 'Shoes', icon: '👟', label: lbl };
    }
    if (isAccessory(item)) return { group: 'Accessories', icon: '⌚', label: 'Accessory' };
    return { group: 'Other', icon: '🧥', label: item.category || 'Garment' };
  }

  function matchItemCategory(item, targetCategory) {
    if (!targetCategory) return true;
    const norm = targetCategory.toLowerCase().trim();
    if (norm === 'all') return true;
    if (norm === 'clean') return item.condition === 'clean';
    if (norm === 'laundry' || norm === 'in laundry') return item.condition === 'dirty';

    if (norm === 'shirts' || norm === 'shirt' || norm === 'tops' || norm === 'top') {
      return isShirt(item);
    }
    if (norm === 'pants' || norm === 'pant' || norm === 'bottoms' || norm === 'bottom') {
      return isPant(item);
    }
    if (norm === 'shoes' || norm === 'shoe' || norm === 'footwear') {
      return isShoe(item);
    }
    if (norm === 'accessories' || norm === 'accessory') {
      return isAccessory(item);
    }
    return (item.category || '').toLowerCase() === norm;
  }
  function getFullOutfitCombinations() {
    const outfits = [];

    // 1. Curated looks from LOOKS_DATA
    LOOKS_DATA.forEach(look => {
      outfits.push({
        id: look.id,
        title: look.title,
        caption: look.caption,
        modelPhoto: look.modelPhoto,
        top: { name: look.top.name, photo: look.top.photo, condition: look.top.condition || 'clean' },
        bottom: { name: look.bottom.name, photo: look.bottom.photo, condition: look.bottom.condition || 'clean' },
        footwear: { name: look.footwear.name, photo: look.footwear.photo, condition: look.footwear.condition || 'clean' },
        accessory: look.accessory ? { name: look.accessory.name, photo: look.accessory.photo, condition: look.accessory.condition || 'clean' } : null,
        isClean: (look.top.condition !== 'dirty' && look.bottom.condition !== 'dirty' && look.footwear.condition !== 'dirty'),
        source: 'curated'
      });
    });

    // 2. Curated options from STYLIST_OPTIONS
    STYLIST_OPTIONS.forEach(opt => {
      if (!outfits.some(o => o.title.toLowerCase() === opt.title.toLowerCase())) {
        const topItem = WARDROBE_ITEMS.find(i => i.name === opt.top.name) || opt.top;
        const botItem = WARDROBE_ITEMS.find(i => i.name === opt.bottom.name) || opt.bottom;
        const shoeItem = WARDROBE_ITEMS.find(i => i.name === opt.footwear.name) || opt.footwear;
        const accItem = WARDROBE_ITEMS.find(i => isAccessory(i)) || null;

        outfits.push({
          id: opt.id,
          title: opt.title,
          caption: opt.caption,
          modelPhoto: opt.modelPhoto,
          top: { name: opt.top.name, photo: opt.top.photo, condition: topItem.condition || 'clean' },
          bottom: { name: opt.bottom.name, photo: opt.bottom.photo, condition: botItem.condition || 'clean' },
          footwear: { name: opt.footwear.name, photo: opt.footwear.photo, condition: shoeItem.condition || 'clean' },
          accessory: accItem ? { name: accItem.name, photo: accItem.photo, condition: accItem.condition || 'clean' } : null,
          isClean: (topItem.condition !== 'dirty' && botItem.condition !== 'dirty' && shoeItem.condition !== 'dirty'),
          source: 'stylist'
        });
      }
    });

    // 3. Saved looks from savedLooksManager
    if (savedLooksManager && typeof savedLooksManager.getAllLooks === 'function') {
      try {
        const saved = savedLooksManager.getAllLooks();
        saved.forEach(sl => {
          if (sl.outfit && !outfits.some(o => o.id === sl.id)) {
            const items = sl.outfit.items || [];
            const t = items.find(i => isShirt(i)) || items[0] || { name: 'Top', photo: 'assets/navy_shirt.jpg' };
            const b = items.find(i => isPant(i)) || items[1] || { name: 'Bottom', photo: 'assets/beige_chinos.jpg' };
            const s = items.find(i => isShoe(i)) || items[2] || { name: 'Shoes', photo: 'assets/white_sneakers.jpg' };
            const a = items.find(i => isAccessory(i)) || null;

            outfits.push({
              id: sl.id,
              title: sl.name || 'Saved Look',
              caption: sl.occasion ? `${sl.occasion.toUpperCase()} • Custom Curated Look` : 'Personal saved outfit',
              modelPhoto: sl.photo || null,
              top: { name: t.name, photo: t.photo || 'assets/navy_shirt.jpg', condition: 'clean' },
              bottom: { name: b.name, photo: b.photo || 'assets/beige_chinos.jpg', condition: 'clean' },
              footwear: { name: s.name, photo: s.photo || 'assets/white_sneakers.jpg', condition: 'clean' },
              accessory: a ? { name: a.name, photo: a.photo, condition: 'clean' } : null,
              isClean: true,
              source: 'saved'
            });
          }
        });
      } catch (e) {
        console.warn('Error reading saved looks for outfits:', e);
      }
    }

    // 4. Dynamic outfit from uploaded clothes if captured clothes exist
    const capturedItems = WARDROBE_ITEMS.filter(i => i.capturedVia === 'clothing_silhouette_capture');
    if (capturedItems.length > 0) {
      const capShirt = capturedItems.find(i => isShirt(i)) || WARDROBE_ITEMS.find(i => isShirt(i) && i.condition === 'clean');
      const capPant = capturedItems.find(i => isPant(i)) || WARDROBE_ITEMS.find(i => isPant(i) && i.condition === 'clean');
      const capShoe = capturedItems.find(i => isShoe(i)) || WARDROBE_ITEMS.find(i => isShoe(i) && i.condition === 'clean');
      const acc = WARDROBE_ITEMS.find(i => isAccessory(i));

      if (capShirt && capPant && capShoe) {
        outfits.unshift({
          id: 'outfit_captured_personal',
          title: 'My Captured Wardrobe Look',
          caption: 'Complete personalized outfit combination featuring your uploaded pieces.',
          modelPhoto: null,
          top: { name: capShirt.name, photo: capShirt.photo, condition: capShirt.condition },
          bottom: { name: capPant.name, photo: capPant.photo, condition: capPant.condition },
          footwear: { name: capShoe.name, photo: capShoe.photo, condition: capShoe.condition },
          accessory: acc ? { name: acc.name, photo: acc.photo, condition: acc.condition } : null,
          isClean: (capShirt.condition === 'clean' && capPant.condition === 'clean' && capShoe.condition === 'clean'),
          source: 'captured'
        });
      }
    }

    return outfits;
  }

  function wearFullOutfit(id) {
    const lookIdx = LOOKS_DATA.findIndex(l => l.id === id);
    if (lookIdx !== -1) {
      state.currentLookIndex = lookIdx;
      renderCurrentLook();
      showToast(`✨ Outfit "${LOOKS_DATA[lookIdx].title}" chosen for Today!`);
      goToScreen('today');
      return;
    }
    const opt = STYLIST_OPTIONS.find(o => o.id === id);
    if (opt) {
      state.builderSelection = {
        top: WARDROBE_ITEMS.find(i => i.name === opt.top.name) || { name: opt.top.name, photo: opt.top.photo, condition: 'clean', fit: 'perfect' },
        bottom: WARDROBE_ITEMS.find(i => i.name === opt.bottom.name) || { name: opt.bottom.name, photo: opt.bottom.photo, condition: 'clean', fit: 'perfect' },
        shoe: WARDROBE_ITEMS.find(i => i.name === opt.footwear.name) || { name: opt.footwear.name, photo: opt.footwear.photo, condition: 'clean', fit: 'perfect' },
        accessory: WARDROBE_ITEMS.find(i => isAccessory(i)) || null
      };
      showToast(`✨ Outfit "${opt.title}" chosen!`);
      goToScreen('today');
      return;
    }
    showToast('✨ Selected outfit ready to wear!');
    goToScreen('today');
  }

  function previewFullOutfit(id) {
    const lookIdx = LOOKS_DATA.findIndex(l => l.id === id);
    if (lookIdx !== -1) {
      state.currentLookIndex = lookIdx;
      renderCurrentLook();
      goToScreen('outfit-details');
      return;
    }
    const opt = STYLIST_OPTIONS.find(o => o.id === id);
    if (opt) {
      state.currentStylistOptionIndex = STYLIST_OPTIONS.findIndex(o => o.id === id);
      goToScreen('ai-stylist');
      return;
    }
    goToScreen('today');
  }

  let _wardrobeGridDirty = true;
  let _lastRenderedWardrobeCat = null;
  let _lastRenderedWardrobeQuery = null;

  function renderWardrobeGrid(category = state.wardrobeActiveCategory, query = '') {
    const containers = [
      document.getElementById('wardrobeCardsGrid'),
      document.getElementById('studioWardrobeCardsGrid')
    ].filter(Boolean);
    if (containers.length === 0) return;

    const activeCat = category || 'All';
    const normCat = activeCat.toLowerCase().trim();
    const q = (query || '').toLowerCase().trim();

    // Fast path: skip DOM rebuild if contents and filters have not changed
    if (!_wardrobeGridDirty && _lastRenderedWardrobeCat === normCat && _lastRenderedWardrobeQuery === q && containers[0] && containers[0].children.length > 0) {
      _wardrobeGridDirty = false;
      _lastRenderedWardrobeCat = normCat;
      _lastRenderedWardrobeQuery = q;
      updateWardrobeCounts();
      return;
    }

    // 1. FULL OUTFIT COMBINATIONS VIEW
    if (normCat === 'full outfit' || normCat === 'full outfits' || normCat === 'outfit' || normCat === 'outfits') {
      let outfits = getFullOutfitCombinations();

      if (q) {
        outfits = outfits.filter(o =>
          o.title.toLowerCase().includes(q) ||
          o.caption.toLowerCase().includes(q) ||
          o.top.name.toLowerCase().includes(q) ||
          o.bottom.name.toLowerCase().includes(q) ||
          o.footwear.name.toLowerCase().includes(q) ||
          (o.accessory && o.accessory.name.toLowerCase().includes(q))
        );
      }

      containers.forEach(c => { c.innerHTML = ''; });

      if (outfits.length === 0) {
        const emptyHtml = `
          <div class="wardrobe-empty-state">
            <span class="empty-icon">👔</span>
            <h3>No outfit combinations found</h3>
            <p>${q ? `No outfits match "${query}".` : 'Add pieces to your wardrobe to create full outfits.'}</p>
            <button class="btn-olive-primary" style="font-size:0.8rem; padding:8px 16px;" onclick="app.goToScreen('custom-builder')">
              Create an Outfit in Studio 🪡
            </button>
          </div>
        `;
        containers.forEach(c => { c.innerHTML = emptyHtml; });
      } else {
        const cardsHtml = outfits.map(outfit => {
          const accHtml = outfit.accessory ? `
            <div class="w-piece-card">
              <div class="w-piece-img-wrap"><img src="${outfit.accessory.photo}" alt="${outfit.accessory.name}" onerror="this.src='assets/leather_watch.jpg'"></div>
              <span class="w-piece-cat">⌚ Acc</span>
              <span class="w-piece-name" title="${outfit.accessory.name}">${outfit.accessory.name}</span>
            </div>
          ` : '';

          return `
            <div class="wardrobe-outfit-box" onclick="app.previewFullOutfit('${outfit.id}')">
              <div class="w-outfit-header-row">
                <div>
                  <span class="w-outfit-tag">Full Outfit</span>
                  <h3 class="w-outfit-title">${outfit.title}</h3>
                  <p class="w-outfit-sub">${outfit.caption}</p>
                </div>
                <span class="w-outfit-clean-badge ${outfit.isClean ? 'clean' : 'laundry'}">
                  ${outfit.isClean ? '✨ Clean & Ready' : '🧺 Contains Laundry'}
                </span>
              </div>

              <div class="w-outfit-pieces-grid">
                <div class="w-piece-card">
                  <div class="w-piece-img-wrap"><img src="${outfit.top.photo}" alt="${outfit.top.name}" onerror="this.src='assets/navy_shirt.jpg'"></div>
                  <span class="w-piece-cat">👕 Shirt</span>
                  <span class="w-piece-name" title="${outfit.top.name}">${outfit.top.name}</span>
                </div>
                <div class="w-piece-card">
                  <div class="w-piece-img-wrap"><img src="${outfit.bottom.photo}" alt="${outfit.bottom.name}" onerror="this.src='assets/beige_chinos.jpg'"></div>
                  <span class="w-piece-cat">👖 Pants</span>
                  <span class="w-piece-name" title="${outfit.bottom.name}">${outfit.bottom.name}</span>
                </div>
                <div class="w-piece-card">
                  <div class="w-piece-img-wrap"><img src="${outfit.footwear.photo}" alt="${outfit.footwear.name}" onerror="this.src='assets/white_sneakers.jpg'"></div>
                  <span class="w-piece-cat">👟 Shoes</span>
                  <span class="w-piece-name" title="${outfit.footwear.name}">${outfit.footwear.name}</span>
                </div>
                ${accHtml}
              </div>

              <div class="w-outfit-actions">
                <button type="button" class="btn-outfit-wear" onclick="event.stopPropagation(); app.wearFullOutfit('${outfit.id}')">
                  <span>✨ Wear this look</span>
                </button>
                <button type="button" class="btn-outfit-preview" onclick="event.stopPropagation(); app.previewFullOutfit('${outfit.id}')">
                  <span>👤 Try in Studio</span>
                </button>
              </div>
            </div>
          `;
        }).join('');
        containers.forEach(c => { c.innerHTML = cardsHtml; });
      }

      _wardrobeGridDirty = false;
      _lastRenderedWardrobeCat = normCat;
      _lastRenderedWardrobeQuery = q;
      updateWardrobeCounts();
      return;
    }

    // 2. CATEGORY-SPECIFIC GARMENTS VIEW
    let items = WARDROBE_ITEMS.slice();

    // Category Filter
    if (activeCat !== 'All') {
      items = items.filter(i => matchItemCategory(i, activeCat));
    }

    // Search Query Filter
    if (q) {
      items = items.filter(i =>
        i.name.toLowerCase().includes(q) ||
        (i.category || '').toLowerCase().includes(q) ||
        (i.subCategory || '').toLowerCase().includes(q)
      );
    }

    // Deduplicate and consolidate legacy dual-side split items
    const seenIds = new Set();
    const dedupedItems = [];
    let candidateDual = null;
    for (const item of items) {
      if (seenIds.has(item.id)) continue;
      seenIds.add(item.id);
      if (item.name === 'Shirt #2' && candidateDual) {
        if (!candidateDual.photoBack) candidateDual.photoBack = item.photoFront || item.photo;
        candidateDual.dualSide = true;
        candidateDual.name = 'Navy Striped Shirt';
        continue;
      }
      if (item.name === 'Shirt #1' || item.name === 'Shirt') {
        candidateDual = item;
      }
      dedupedItems.push(item);
    }
    items = dedupedItems;

    containers.forEach(c => { c.innerHTML = ''; });

    if (items.length === 0) {
      const emptyHtml = `
        <div class="wardrobe-empty-state">
          <span class="empty-icon">${activeCat === 'Shirts' ? '👕' : (activeCat === 'Pants' ? '👖' : (activeCat === 'Shoes' ? '👟' : (activeCat === 'Accessories' ? '⌚' : '👗')))}</span>
          <h3>No ${activeCat} found</h3>
          <p>${q ? `No items match "${query}" in this category.` : `You don't have any items in ${activeCat} yet.`}</p>
          <button class="btn-olive-primary" style="font-size:0.8rem; padding:8px 16px;" onclick="app.openClothingCaptureMenu()">
            + Add to ${activeCat}
          </button>
        </div>
      `;
      containers.forEach(c => { c.innerHTML = emptyHtml; });
    } else {
      const itemsHtml = items.map(item => {
        const isClean = item.condition === 'clean';
        const statusBadge = isClean
          ? `<span class="w-status-chip clean" onclick="event.stopPropagation(); app.toggleItemCondition('${item.id}')" title="Tap to mark in laundry">✨ Ready</span>`
          : `<span class="w-status-chip dirty" onclick="event.stopPropagation(); app.toggleItemCondition('${item.id}')" title="Tap to mark ready">🧺 In Care</span>`;

        const fitLabel = item.fit === 'tight' ? 'Fitted' : item.fit === 'loose' ? 'Relaxed' : 'Tailored';
        const meta = getItemCategoryMeta(item);

        const isEquipped = Boolean(
          state.activeLook && (
            state.activeLook.top === item.name ||
            state.activeLook.bottom === item.name ||
            state.activeLook.shoes === item.name ||
            state.activeLook.accessory === item.name
          )
        );

        return `
          <div class="wardrobe-item-box wardrobe-ref-card ${isEquipped ? 'is-equipped' : ''}" onclick="app.wardrobeEquipAndShowStudio('${item.id}')" title="${item.name}">
            <div class="w-img-wrap w-img-wrap-ref">
              <img src="${item.photo}" alt="${item.name}" loading="lazy" onerror="this.src='assets/navy_shirt.jpg'">
              <div class="w-floating-wear-capsule" onclick="event.stopPropagation()">
                <button type="button" class="btn-card-wear-pill ${isEquipped ? 'is-active-worn' : ''}" onclick="app.wardrobeEquipAndShowStudio('${item.id}')" title="Wear on 3D Mannequin">
                  <svg class="w-hanger-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M12 7a2 2 0 1 0-2-2c0 1.2 2 2 2 3.5l8 5.2a1.3 1.3 0 0 1-.7 2.3H4.7a1.3 1.3 0 0 1-.7-2.3L12 8.5" />
                  </svg>
                  <span>${isEquipped ? 'Wearing' : 'Wear'}</span>
                </button>
                <button type="button" class="w-dots-btn-ref" onclick="app.openConditionModal('${item.id}')" title="Garment options" aria-label="Garment options">⋮</button>
              </div>
            </div>
          </div>
        `;
      }).join('');
      containers.forEach(c => { c.innerHTML = itemsHtml; });
    }

    _wardrobeGridDirty = false;
    _lastRenderedWardrobeCat = normCat;
    _lastRenderedWardrobeQuery = q;
    updateWardrobeCounts();
  }

  function createWardrobeCardElement(item) {
    const card = document.createElement('div');
    card.className = 'wardrobe-luxury-card';
    card.setAttribute('data-item-id', item.id);

    const isClean = item.condition === 'clean';
    const condClass = isClean ? 'clean' : 'dirty';
    const condText = isClean ? 'Ready' : 'In Care';

    const fitLabel = item.fit === 'tight' ? 'Fitted' : item.fit === 'loose' ? 'Relaxed' : 'Tailored';
    const meta = getItemCategoryMeta(item);

    card.innerHTML = `
      <div class="w-card-visual" onclick="app.wardrobeOpenZoom('${item.id}')">
        <img src="${item.photo}" alt="${item.name}" loading="lazy" draggable="false" onerror="this.src='assets/navy_shirt.jpg'">
        <div class="w-card-glamour-shine"></div>
        <span class="w-item-cat-badge">${meta.icon} ${meta.label}</span>
        <span class="w-status-bubble ${condClass}" onclick="event.stopPropagation(); app.toggleItemCondition('${item.id}')" title="Tap to toggle laundry status">
          ${isClean ? '✨ ' + condText : '🧺 ' + condText}
        </span>
        <button class="w-zoom-preview-trigger" onclick="event.stopPropagation(); app.wardrobeOpenZoom('${item.id}')" title="Inspect & Drag">
          <span>🔍</span>
        </button>
      </div>
      <div class="w-card-details" onclick="app.wardrobeOpenZoom('${item.id}')">
        <div class="w-card-headline">${item.name}</div>
        <div class="w-card-pills-row">
          <span class="w-fit-pill ${item.fit || 'perfect'}">${fitLabel}</span>
          <span class="w-drag-affordance-hint">Drag ➔</span>
        </div>
      </div>
    `;

    return card;
  }

  function wardrobeOpenZoom(itemId) {
    const item = WARDROBE_ITEMS.find(i => i.id === itemId);
    if (!item) return;
    _wSelectedGarment = item;

    const zCard = document.getElementById('wZoomedCard');
    const backdrop = document.getElementById('wZoomBackdrop');
    if (!zCard || !backdrop) return;

    document.getElementById('wZoomedImg').src = item.photo;
    document.getElementById('wZoomedImg').alt = item.name;
    document.getElementById('wZoomedName').textContent = item.name;

    const catBadge = document.getElementById('wZoomedCat');
    if (catBadge) catBadge.textContent = item.category.toUpperCase();

    const fitBadge = document.getElementById('wZoomedFit');
    if (fitBadge) {
      const fitDesc = item.fit === 'tight' ? 'Snug silhouette' : item.fit === 'loose' ? 'Relaxed drape' : 'Perfect bespoke fit';
      const condDesc = item.condition === 'clean' ? '✨ Pristine' : '🧺 Laundry';
      fitBadge.textContent = `${fitDesc} · ${condDesc}`;
    }

    backdrop.classList.add('active');
    zCard.classList.add('active');
  }

  function wardrobeCloseZoom() {
    const zCard = document.getElementById('wZoomedCard');
    const backdrop = document.getElementById('wZoomBackdrop');
    if (zCard) zCard.classList.remove('active');
    if (backdrop) backdrop.classList.remove('active');
  }

  function deleteWardrobeItem(itemId, confirmFirst = false) {
    const item = WARDROBE_ITEMS.find(i => i.id === itemId);
    if (!item) return;

    if (confirmFirst) {
      const ok = confirm(`Remove "${item.name}" from your wardrobe?`);
      if (!ok) return;
    }

    // 1. Remove from WARDROBE_ITEMS array
    const wIdx = WARDROBE_ITEMS.findIndex(i => i.id === itemId);
    if (wIdx !== -1) {
      WARDROBE_ITEMS.splice(wIdx, 1);
    }

    // 2. Remove from state.wardrobe
    if (Array.isArray(state.wardrobe)) {
      state.wardrobe = state.wardrobe.filter(i => i.id !== itemId);
    }

    // 3. Remove from localStorage captured wardrobe
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const saved = JSON.parse(localStorage.getItem('woobi_captured_wardrobe_v1') || '[]');
        const updated = saved.filter(i => i.id !== itemId && i.name !== item.name && (!item.captureItemId || i.captureItemId !== item.captureItemId));
        localStorage.setItem('woobi_captured_wardrobe_v1', JSON.stringify(updated));
      }
    } catch (err) {
      console.warn('Error deleting from localStorage:', err);
    }

    // 4. Unequip from mannequin if currently worn
    const catMap = {
      Tops: 'top',
      Shirts: 'top',
      Shirt: 'top',
      Top: 'top',
      Bottoms: 'bottom',
      Pants: 'bottom',
      Trousers: 'bottom',
      Bottom: 'bottom',
      Shoes: 'shoes',
      Footwear: 'shoes',
      Sandals: 'shoes',
      Accessories: 'accessory'
    };
    const engineCat = catMap[item.category] || 'top';

    const isEquippedInActiveLook = state.activeLook && (
      state.activeLook[engineCat] === item.name ||
      state.activeLook[engineCat] === item.id
    );

    const studio = window.Studio3D || window.studio3d;
    const tryOn = studio && studio.features && studio.features.tryOn;
    const isEquippedIn3D = tryOn && tryOn.equippedOutfit && (
      tryOn.equippedOutfit[engineCat] === item.id ||
      tryOn.equippedOutfit[engineCat] === item.name
    );

    if (isEquippedInActiveLook || isEquippedIn3D) {
      const defaultOutfit = {
        top: 'navy_shirt',
        bottom: 'beige_chinos',
        shoes: 'white_sneakers',
        accessory: null
      };
      const defaultNames = {
        top: 'Navy shirt',
        bottom: 'Beige chinos',
        shoes: 'White sneakers',
        accessory: 'None'
      };

      if (state.activeLook) {
        state.activeLook[engineCat] = defaultNames[engineCat] || '';
      }

      if (studio && typeof studio.equipGarment === 'function') {
        try {
          if (defaultOutfit[engineCat]) {
            studio.equipGarment(engineCat, defaultOutfit[engineCat]);
          } else if (tryOn && typeof tryOn.removeGarment === 'function') {
            tryOn.removeGarment(engineCat);
          }
        } catch (e) {
          console.warn('Error resetting slot on avatar:', e);
        }
      }
    }

    // 5. Close zoom modal if it was open for this item
    wardrobeCloseZoom();

    // 6. Refresh UI components
    _wardrobeGridDirty = true;
    if (typeof renderWardrobeGrid === 'function') {
      renderWardrobeGrid();
    }
    if (typeof updateWardrobeCounts === 'function') {
      updateWardrobeCounts();
    }
    if (typeof updateStylistWardrobeStats === 'function') {
      updateStylistWardrobeStats();
    }
    if (typeof renderSerenGarments === 'function') {
      renderSerenGarments();
    }
    if (typeof renderQuickPickerContent === 'function') {
      renderQuickPickerContent();
    }

    if (typeof showToast === 'function') {
      showToast(`✓ Removed "${item.name}" from wardrobe`);
    }

    if (navigator.vibrate) {
      try { navigator.vibrate(20); } catch (_) {}
    }
  }

  function confirmDeleteCurrentWardrobeItem() {
    if (!_wSelectedGarment) return;
    deleteWardrobeItem(_wSelectedGarment.id, true);
  }

  function wardrobeStartDrag(e) {
    if (!_wSelectedGarment) return;
    e.preventDefault();
    e.stopPropagation();

    // Close preview modal and initiate grand drag experience
    wardrobeCloseZoom();

    const ghost = document.getElementById('wDragGhost');
    const ghostImg = document.getElementById('wGhostImg');
    if (!ghost || !ghostImg) return;

    ghostImg.src = _wSelectedGarment.photo;
    ghostImg.alt = _wSelectedGarment.name;

    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    ghost.style.left = (clientX - 50) + 'px';
    ghost.style.top = (clientY - 65) + 'px';
    ghost.classList.add('active');

    // Activate global drop target overlay
    const dropTarget = document.getElementById('wMannequinDropTarget');
    if (dropTarget) dropTarget.classList.add('active');

    _wIsDragging = true;

    if (e.touches) {
      document.addEventListener('touchmove', _wOnPointerMove, { passive: false });
      document.addEventListener('touchend', _wOnPointerUp, { once: true });
    } else {
      document.addEventListener('mousemove', _wOnPointerMove);
      document.addEventListener('mouseup', _wOnPointerUp, { once: true });
    }
  }

  function _wOnPointerMove(e) {
    if (!_wIsDragging) return;
    e.preventDefault();

    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    const ghost = document.getElementById('wDragGhost');
    if (ghost) {
      ghost.style.left = (clientX - 50) + 'px';
      ghost.style.top = (clientY - 65) + 'px';
    }

    const dropTarget = document.getElementById('wMannequinDropTarget');
    if (dropTarget) {
      const rect = dropTarget.getBoundingClientRect();
      const isOver = clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
      dropTarget.classList.toggle('hovering', isOver);
    }
  }

  function _wOnPointerUp(e) {
    if (!_wIsDragging) return;
    _wIsDragging = false;

    document.removeEventListener('touchmove', _wOnPointerMove);
    document.removeEventListener('mousemove', _wOnPointerMove);

    const clientX = e.changedTouches ? e.changedTouches[0].clientX : e.clientX;
    const clientY = e.changedTouches ? e.changedTouches[0].clientY : e.clientY;

    const ghost = document.getElementById('wDragGhost');
    if (ghost) ghost.classList.remove('active');

    const dropTarget = document.getElementById('wMannequinDropTarget');
    let isDropSuccess = false;
    if (dropTarget) {
      const rect = dropTarget.getBoundingClientRect();
      isDropSuccess = clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
      dropTarget.classList.remove('active', 'hovering');
    }

    if (isDropSuccess && _wSelectedGarment) {
      wardrobeEquipToMannequin(_wSelectedGarment);
    } else if (_wSelectedGarment) {
      showToast(`Hint: Drop inside the portal to dress your mannequin! ✨`);
    }
  }

  function wardrobeQuickEquip() {
    if (!_wSelectedGarment) return;
    wardrobeCloseZoom();
    wardrobeEquipToMannequin(_wSelectedGarment);
  }

  function wardrobeViewOnStudio() {
    if (!_wSelectedGarment) return;
    wardrobeQuickEquip();
  }

  function wardrobeEquipToMannequin(item) {
    if (!item) return;

    const catMap = {
      Tops: 'top',
      Shirts: 'top',
      Shirt: 'top',
      Top: 'top',
      Bottoms: 'bottom',
      Pants: 'bottom',
      Trousers: 'bottom',
      Bottom: 'bottom',
      Shoes: 'shoes',
      Footwear: 'shoes',
      Sandals: 'shoes',
      Accessories: 'accessory'
    };
    const engineCat = catMap[item.category] || 'top';

    if (!state.activeLook) {
      state.activeLook = { top: 'Navy shirt', bottom: 'Beige chinos', shoes: 'White sneakers' };
    }
    if (engineCat === 'top') state.activeLook.top = item.name;
    else if (engineCat === 'bottom') state.activeLook.bottom = item.name;
    else if (engineCat === 'shoes') state.activeLook.shoes = item.name;
    else if (engineCat === 'accessory') state.activeLook.accessory = item.name;

    const idMap = {
      'Navy shirt': 'navy_shirt',
      'White linen shirt': 'white_linen_shirt',
      'Cream kurta': 'cream_kurta',
      'Maroon top': 'maroon_top',
      'Tailored blazer': 'tailored_blazer',
      'Terracotta tee': 'terracotta_tee',
      'Indigo kurti': 'indigo_kurti',
      'Beige chinos': 'beige_chinos',
      'Dark denim': 'dark_denim',
      'Dark skirt': 'dark_skirt',
      'Cream palazzo': 'cream_palazzo',
      'White sneakers': 'white_sneakers',
      'Tan loafers': 'tan_loafers',
      'Black trainers': 'black_trainers',
      'Brown sandals': 'brown_sandals',
      'Leather watch': 'leather_watch'
    };
    const colorMap = {
      'Navy shirt': 0x243242,
      'White linen shirt': 0xF5F2EB,
      'Cream kurta': 0xEDE3D0,
      'Maroon top': 0x6E1D2D,
      'Tailored blazer': 0x2D2E33,
      'Terracotta tee': 0xBF5B3D,
      'Indigo kurti': 0x20355B,
      'Beige chinos': 0xC2B299,
      'Dark denim': 0x1C2738,
      'Dark skirt': 0x1E1E22,
      'Cream palazzo': 0xF0E9DC,
      'White sneakers': 0xF8F8F8,
      'Tan loafers': 0x8C5432,
      'Black trainers': 0x222225,
      'Brown sandals': 0x6E543C,
      'Leather watch': 0x3A2618
    };
    const garmentId = idMap[item.name] || item.id || 'navy_shirt';
    const garmentColor = item.color !== undefined ? item.color : colorMap[item.name];

    const isUploadedItem = !!(
      item.isUserUploaded ||
      (item.id && (item.id.startsWith('wardrobe_item_') || item.id.startsWith('custom_') || item.id.startsWith('ai_item_'))) ||
      (typeof (item.photoFront || item.photo) === 'string' && ((item.photoFront || item.photo).startsWith('data:') || (item.photoFront || item.photo).includes('blob:')))
    );

    const dynamicPayload = {
      id: garmentId,
      name: item.name,
      category: engineCat,
      subcategory: item.structuredGarment?.subcategory || item.subCategory || item.subcategory || null,
      fit: item.structuredGarment?.fit || item.fit || 'regular',
      sleeveType: item.structuredGarment?.sleeve_type || item.sleeveType || null,
      collarType: item.structuredGarment?.collar_type || item.collarType || null,
      silhouette: item.structuredGarment?.silhouette || item.silhouette || null,
      pattern: item.structuredGarment?.pattern || item.pattern || 'solid',
      structuredGarment: item.structuredGarment || null,
      photo: item.photoFront || item.photo,
      photoFront: item.photoFront || item.photo,
      photoBack: item.photoBack || null,
      hdColor: item.hdColor || null,
      color: garmentColor,
      isUserUploaded: isUploadedItem,
      patternSwatch: item.patternSwatch || null
    };

    if (window.WoobiTryOn && typeof window.WoobiTryOn.registerDynamicGarment === 'function') {
      window.WoobiTryOn.registerDynamicGarment(dynamicPayload);
    }

    // Transfer seamlessly to Studio Screen if not already on it
    if (state.currentScreen !== 'today') {
      goToScreen('today');
    }

    const pickerCard = document.getElementById('mannequinQuickPickerCard');
    const isPickerActive = pickerCard && pickerCard.classList.contains('visible');

    const studio = window.Studio3D || window.studio3d;
    if (studio && typeof studio.equipGarment === 'function') {
      try {
        studio.equipGarment(engineCat, garmentId, {
          ...dynamicPayload,
          item: item,
          garment: item
        });
        if (typeof studio.setCameraState === 'function') {
          studio.setCameraState(isPickerActive ? 'MANNEQUIN_FULL_BODY_FIT' : 'STUDIO_OVERVIEW');
        }
      } catch (err) {
        console.warn('Could not equip garment:', err);
      }
    }

    const sparkles = document.getElementById('serenSparkles');
    if (sparkles) {
      sparkles.classList.add('active');
      setTimeout(function() { sparkles.classList.remove('active'); }, 1400);
    }

    showToast(`✦ ${item.name} fitted on your studio mannequin! ♡`);

    // In Free Fire Vault mode (picker card open), keep the drawer open and camera framed head-to-toe
    if (!isPickerActive) {
      setTimeout(function() {
        serenToggleWardrobe(false);
        const studio = window.Studio3D || window.studio3d;
        if (studio && typeof studio.setCameraState === 'function') {
          studio.setCameraState('STUDIO_OVERVIEW');
        }
      }, 350);
    }
  }

  // =========================================================================
  // FROSTED GLOSSY SINGLE-CARD RUNWAY SWIPER FOR 3D MANNEQUIN BODY PART TAPS
  // =========================================================================
  let pickerCurrentZone = 'bottoms';
  let pickerSearchQuery = '';
  let pickerFilterMode = 'all'; // 'all', 'clean', 'favorites'
  let pickerHeroIndex = 0;
  let pickerFilteredItems = [];
  let pickerTouchStartX = 0;
  let pickerTouchStartY = 0;
  let pickerTouchEventsAttached = false;
  let pickerAutoSwipeTimer = null;
  let pickerAutoSwipeActive = false;

  function startPickerAutoSwipe() {
    stopPickerAutoSwipe();
  }

  function stopPickerAutoSwipe() {
    pickerAutoSwipeActive = false;
    if (pickerAutoSwipeTimer) {
      clearInterval(pickerAutoSwipeTimer);
      pickerAutoSwipeTimer = null;
    }
  }

  function togglePickerAutoSwipe() {}
  function updatePickerAutoSwipeUI() {}

  function getZoneCategoryKey(zone) {
    const z = (zone || '').toLowerCase();
    if (z.includes('top') || z.includes('shirt') || z.includes('jacket') || z.includes('torso')) {
      return 'tops';
    } else if (z.includes('bottom') || z.includes('pant') || z.includes('skirt') || z.includes('trouser')) {
      return 'bottoms';
    } else if (z.includes('shoe') || z.includes('feet') || z.includes('footwear')) {
      return 'shoes';
    } else if (z.includes('acc') || z.includes('head') || z.includes('hat') || z.includes('watch')) {
      return 'accessories';
    }
    return 'tops';
  }

  function getZoneTitle(categoryKey) {
    switch (categoryKey) {
      case 'tops': return 'Tops';
      case 'bottoms': return 'Bottoms';
      case 'shoes': return 'Shoes';
      case 'accessories': return 'Accessories';
      default: return 'Garments';
    }
  }

  function getZoneItems(categoryKey) {
    const userWardrobe = Array.isArray(state.wardrobe) ? state.wardrobe : [];
    const pool = [...userWardrobe, ...WARDROBE_ITEMS.filter(item => !userWardrobe.some(u => u.id === item.id))];

    const categoryFiltered = pool.filter(item => {
      const c = (item.category || '').toLowerCase().trim();
      if (categoryKey === 'tops') return c === 'tops' || c === 'top' || (typeof isShirt === 'function' && isShirt(item));
      if (categoryKey === 'bottoms') return c === 'bottoms' || c === 'bottom' || (typeof isPant === 'function' && isPant(item));
      if (categoryKey === 'shoes') return c === 'shoes' || c === 'shoe' || (typeof isSho === 'function' && isSho(item));
      if (categoryKey === 'accessories') return c === 'accessories' || c === 'accessory' || (typeof isAcc === 'function' && isAcc(item));
      return false;
    });

    // Deduplicate and consolidate legacy dual-side split items (e.g. Shirt #1 + Shirt #2)
    const seenIds = new Set();
    const deduplicated = [];
    let candidateDual = null;

    for (const item of categoryFiltered) {
      if (seenIds.has(item.id)) continue;
      seenIds.add(item.id);

      if (item.name === 'Shirt #2' && candidateDual) {
        if (!candidateDual.photoBack) candidateDual.photoBack = item.photoFront || item.photo;
        candidateDual.dualSide = true;
        candidateDual.name = 'Navy Striped Shirt';
        continue;
      }
      if (item.name === 'Shirt #1' || item.name === 'Shirt') {
        candidateDual = item;
      }
      deduplicated.push(item);
    }

    return deduplicated;
  }

  function renderQuickPickerContent() {
    const categoryKey = pickerCurrentZone;
    const titleText = getZoneTitle(categoryKey);
    let items = getZoneItems(categoryKey);

    pickerFilteredItems = items;

    // Ensure hero index is clamped within bounds
    if (pickerHeroIndex >= pickerFilteredItems.length) {
      pickerHeroIndex = Math.max(0, pickerFilteredItems.length - 1);
    }
    if (pickerHeroIndex < 0) {
      pickerHeroIndex = 0;
    }

    // Visual Category Icon Mapping
    const catIconEl = document.getElementById('pickerCatIcon');
    if (catIconEl) {
      if (categoryKey === 'tops') {
        catIconEl.innerHTML = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/></svg>`;
      } else if (categoryKey === 'bottoms') {
        catIconEl.innerHTML = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5.5" y="3.5" width="13" height="17" rx="2.5"/><line x1="12" y1="8" x2="12" y2="20.5"/></svg>`;
      } else if (categoryKey === 'shoes') {
        catIconEl.innerHTML = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 17.5h20v2H2z"/><path d="M4 17.5V9a2 2 0 0 1 2-2h3l4 5.5h7a2 2 0 0 1 2 2v3"/></svg>`;
      } else {
        catIconEl.innerHTML = `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;
      }
    }

    const titleEl = document.getElementById('pickerMainTitle');
    if (titleEl) titleEl.textContent = titleText;

    const countEl = document.getElementById('pickerItemCount');
    if (countEl) countEl.textContent = `${items.length} styles`;

    const stageMount = document.getElementById('pickerCarouselStage') || document.getElementById('pickerHeroStage');
    if (stageMount) {
      if (pickerFilteredItems.length === 0) {
        stageMount.innerHTML = `
          <div style="padding: 24px 12px; text-align: center; color: var(--text-muted); font-size: 12px; width: 100%;">
            No ${titleText.toLowerCase()} found in wardrobe.
          </div>
        `;
      } else {
        stageMount.innerHTML = pickerFilteredItems.map((item, idx) => {
          const photo = item.photoFront || item.photo || 'assets/placeholder_outfit.jpg';
          const isSelected = (idx === pickerHeroIndex);
          return `
            <div class="picker-item-card ${isSelected ? 'is-active' : ''}" 
                 data-picker-index="${idx}" 
                 onclick="app.selectQuickPickerGarment('${item.id}', ${idx})" 
                 role="button" 
                 tabindex="0" 
                 title="${item.name}">
              <div class="picker-item-thumb-box">
                <img src="${photo}" alt="${item.name}" class="picker-item-img" loading="lazy">
              </div>
              <div class="picker-item-name">${item.name}</div>
            </div>
          `;
        }).join('');

        // Smoothly scroll active card to center
        requestAnimationFrame(() => {
          const activeCard = stageMount.querySelector(`[data-picker-index="${pickerHeroIndex}"]`);
          if (activeCard) {
            activeCard.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
          }
        });

        // Attach native scroll/swipe detection: snaps to nearest item and equips it
        if (!stageMount._scrollListenerAttached) {
          let scrollDebounce = null;
          stageMount.addEventListener('scroll', () => {
            if (scrollDebounce) clearTimeout(scrollDebounce);
            scrollDebounce = setTimeout(() => {
              // High-performance calculation without getBoundingClientRect layout thrashing
              const cardStride = 126; // 114px card width + 12px gap
              const closestIdx = Math.max(0, Math.min(pickerFilteredItems.length - 1, Math.round(stageMount.scrollLeft / cardStride)));

              if (closestIdx !== pickerHeroIndex && pickerFilteredItems[closestIdx]) {
                pickerHeroIndex = closestIdx;
                const cards = stageMount.querySelectorAll('.picker-item-card');
                cards.forEach(c => c.classList.remove('is-active'));
                const newActive = stageMount.querySelector(`[data-picker-index="${closestIdx}"]`);
                if (newActive) newActive.classList.add('is-active');
                autoEquipCurrentHeroGarment();
              }
            }, 60);
          }, { passive: true });
          stageMount._scrollListenerAttached = true;
        }
      }
    }
  }

  function updatePickerPaginationDots() {}

  function pickerGoNext() {
    if (!pickerFilteredItems || pickerFilteredItems.length === 0) return;
    const nextIdx = (pickerHeroIndex + 1) % pickerFilteredItems.length;
    selectQuickPickerGarment(pickerFilteredItems[nextIdx].id, nextIdx);
  }

  function pickerGoPrev() {
    if (!pickerFilteredItems || pickerFilteredItems.length === 0) return;
    const prevIdx = (pickerHeroIndex - 1 + pickerFilteredItems.length) % pickerFilteredItems.length;
    selectQuickPickerGarment(pickerFilteredItems[prevIdx].id, prevIdx);
  }

  function autoEquipCurrentHeroGarment() {
    if (!pickerFilteredItems || pickerFilteredItems.length === 0) return;
    const item = pickerFilteredItems[pickerHeroIndex];
    if (item) {
      wardrobeEquipToMannequin(item);
    }
  }

  function toggleWearCurrentHeroItem() {
    autoEquipCurrentHeroGarment();
  }

  // Compatibility aliases
  function pickerScrollNext() { pickerGoNext(); }
  function pickerScrollPrev() { pickerGoPrev(); }
  function selectQuickPickerGarment(itemId, idx) {
    let targetIdx = idx;
    if (typeof targetIdx !== 'number') {
      targetIdx = pickerFilteredItems.findIndex(i => i.id === itemId);
    }
    if (targetIdx !== -1 && targetIdx < pickerFilteredItems.length) {
      pickerHeroIndex = targetIdx;
      const stageMount = document.getElementById('pickerCarouselStage');
      if (stageMount) {
        const cards = stageMount.querySelectorAll('.picker-item-card');
        cards.forEach(c => c.classList.remove('is-active'));
        const activeCard = stageMount.querySelector(`[data-picker-index="${targetIdx}"]`);
        if (activeCard) {
          activeCard.classList.add('is-active');
          activeCard.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      }
      autoEquipCurrentHeroGarment();
    }
  }

  function togglePickerFilter() {}
  function togglePickerSearch() {}
  function filterPickerItems(query) {}

  function openBodyPartWardrobeCard(zone = 'tops') {
    const card = document.getElementById('mannequinQuickPickerCard');
    if (!card) return;

    pickerCurrentZone = getZoneCategoryKey(zone);

    // Frame the mannequin centered and elevated into the upper portion above the card
    const studio = window.Studio3D || window.studio3d;
    if (studio && typeof studio.setCameraState === 'function') {
      studio.setCameraState('MANNEQUIN_FULL_BODY_FIT');
    }

    // Hide floating bottom nav and top nav simultaneously so quick picker card sits down cleanly and mannequin has full focus
    const bottomNav = document.getElementById('studioBottomNav');
    if (bottomNav) {
      bottomNav.classList.add('nav-hidden-for-picker');
    }
    const topNav = document.getElementById('streakTrioRow') || document.querySelector('.seren-header');
    if (topNav) {
      topNav.classList.add('nav-hidden-for-picker');
    }
    const controlsDock = document.getElementById('studioControlsDock');
    if (controlsDock) {
      controlsDock.classList.add('nav-hidden-for-picker');
    }

    // Default to the currently equipped item if one matches
    const items = getZoneItems(pickerCurrentZone);
    const eqIdx = items.findIndex(it => state.activeLook && (
      (pickerCurrentZone === 'tops' && state.activeLook.top === it.name) ||
      (pickerCurrentZone === 'bottoms' && state.activeLook.bottom === it.name) ||
      (pickerCurrentZone === 'shoes' && state.activeLook.shoes === it.name)
    ));
    pickerHeroIndex = eqIdx !== -1 ? eqIdx : 0;

    renderQuickPickerContent();

    const backdrop = document.getElementById('pickerDismissBackdrop');
    if (backdrop) backdrop.classList.remove('hidden');

    card.classList.remove('hidden');
    requestAnimationFrame(() => {
      card.classList.add('visible');
    });

    if (navigator.vibrate) {
      try { navigator.vibrate(25); } catch (e) {}
    }
  }

  function closeMannequinQuickPicker() {
    // Stop auto-swipe timer immediately
    stopPickerAutoSwipe();

    const backdrop = document.getElementById('pickerDismissBackdrop');
    if (backdrop) backdrop.classList.add('hidden');

    const card = document.getElementById('mannequinQuickPickerCard');
    if (card) {
      card.classList.remove('visible');
      setTimeout(() => card.classList.add('hidden'), 220);
    }

    // Restore floating bottom nav and top nav simultaneously
    const bottomNav = document.getElementById('studioBottomNav');
    if (bottomNav) {
      bottomNav.classList.remove('nav-hidden-for-picker');
    }
    const topNav = document.getElementById('streakTrioRow') || document.querySelector('.seren-header');
    if (topNav) {
      topNav.classList.remove('nav-hidden-for-picker');
    }
    const controlsDock = document.getElementById('studioControlsDock');
    if (controlsDock) {
      controlsDock.classList.remove('nav-hidden-for-picker');
    }

    // Smoothly restore overview camera framing (normal size and position with updated dresses)
    const studio = window.Studio3D || window.studio3d;
    if (studio && typeof studio.setCameraState === 'function') {
      studio.setCameraState('STUDIO_OVERVIEW');
    }
  }

  function handlePickerBackdropClick(event) {
    if (event) {
      const clientX = event.clientX;
      const clientY = event.clientY;
      const studio = window.Studio3D || window.studio3d;
      if (studio && typeof studio.raycastMannequinZone === 'function') {
        const hitZone = studio.raycastMannequinZone(clientX, clientY);
        if (hitZone) {
          openBodyPartWardrobeCard(hitZone);
          return;
        }
      }
    }
    closeMannequinQuickPicker();
  }

  function filterWardrobeCategory(cat, btn) {
    state.wardrobeActiveCategory = cat;
    if (btn) {
      document.querySelectorAll('#wardrobeCatFilter .cat-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    }
    const searchInput = document.getElementById('wardrobeSearchInput');
    const query = searchInput ? searchInput.value : '';
    renderWardrobeGrid(cat, query);
  }

  function filterWardrobeGrid() {
    const searchInput = document.getElementById('studioWardrobeSearchInput') || document.getElementById('wardrobeSearchInput');
    const query = searchInput ? searchInput.value : '';
    renderWardrobeGrid(state.wardrobeActiveCategory, query);
  }

  function filterStudioWardrobeCategory(cat, btn) {
    state.wardrobeActiveCategory = cat;
    if (btn) {
      document.querySelectorAll('#studioWardrobeCatFilter .cat-pill').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('#wardrobeCatFilter .cat-pill').forEach(b => {
        if (b.textContent.trim().toLowerCase() === btn.textContent.trim().toLowerCase() || b.textContent.includes(cat)) {
          b.classList.add('active');
        } else {
          b.classList.remove('active');
        }
      });
      btn.classList.add('active');
    }
    const searchInput = document.getElementById('studioWardrobeSearchInput') || document.getElementById('wardrobeSearchInput');
    const query = searchInput ? searchInput.value : '';
    renderWardrobeGrid(cat, query);
  }

  function wardrobeEquipById(itemId) {
    const item = WARDROBE_ITEMS.find(i => i.id === itemId);
    if (!item) return;
    _wSelectedGarment = item;
    wardrobeEquipToMannequin(item);
  }

  function wardrobeEquipAndShowStudio(itemId) {
    wardrobeEquipById(itemId);
    _wardrobeGridDirty = true;
    renderWardrobeGrid();
    if (state.currentScreen !== 'today') {
      goToScreen('today');
    }
  }

  function updateWardrobeCounts() {
    const cleanCount = WARDROBE_ITEMS.filter(i => i.condition === 'clean').length;
    const dirtyCount = WARDROBE_ITEMS.filter(i => i.condition === 'dirty').length;

    const countLabel = document.getElementById('wardrobeCountLabel');
    if (countLabel) {
      const normCat = (state.wardrobeActiveCategory || 'All').toLowerCase().trim();
      if (normCat === 'full outfit' || normCat === 'full outfits' || normCat === 'outfit' || normCat === 'outfits') {
        const outfits = getFullOutfitCombinations();
        countLabel.textContent = `${outfits.length} complete looks`;
      } else if (normCat !== 'all') {
        const catItems = WARDROBE_ITEMS.filter(i => matchItemCategory(i, state.wardrobeActiveCategory));
        countLabel.textContent = `${catItems.length} items`;
      } else {
        countLabel.textContent = `${WARDROBE_ITEMS.length} items`;
      }
    }

    const cleanEl = document.getElementById('wardrobeCleanCount');
    const dirtyEl = document.getElementById('wardrobeLaundryCount');
    if (cleanEl) cleanEl.textContent = cleanCount;
    if (dirtyEl) dirtyEl.textContent = dirtyCount;

    const studioCountLabel = document.getElementById('studioWardrobeCountLabel');
    const studioCleanEl = document.getElementById('studioWardrobeCleanCount');
    const studioDirtyEl = document.getElementById('studioWardrobeLaundryCount');
    if (studioCountLabel && countLabel) studioCountLabel.textContent = countLabel.textContent;
    if (studioCleanEl) studioCleanEl.textContent = cleanCount;
    if (studioDirtyEl) studioDirtyEl.textContent = dirtyCount;
  }

  function toggleItemCondition(itemId) {
    const item = WARDROBE_ITEMS.find(i => i.id === itemId);
    if (!item) return;

    if (item.condition === 'clean') {
      item.condition = 'dirty';
      showToast(`🧺 Marked "${item.name}" as in laundry (excluded from outfits)`);
    } else {
      item.condition = 'clean';
      showToast(`✨ Marked "${item.name}" as clean & ready to style!`);
    }

    persistWardrobe();
    _wardrobeGridDirty = true;
    renderWardrobeGrid();
    updateStylistWardrobeStats();
}

  function openConditionModal(itemId) {
    const item = WARDROBE_ITEMS.find(i => i.id === itemId) || (state.wardrobe && state.wardrobe.find(i => i.id === itemId));
    if (!item) return;

    state.activeEditingItemId = itemId;
    state.modalCondition = item.condition || 'clean';
    state.modalFit = item.fit || 'perfect';

    const modal = document.getElementById('itemConditionModal');
    const imgEl = document.getElementById('modalItemImg');
    const titleEl = document.getElementById('modalItemTitle');
    const catEl = document.getElementById('modalItemCat');

    if (imgEl) imgEl.src = item.photo;
    if (titleEl) titleEl.textContent = item.name;
    if (catEl) catEl.textContent = `${item.category} · ${(item.fit || 'perfect').toUpperCase()}`;

    // Update active pills
    selectModalCondition(item.condition || 'clean');
    selectModalFit(item.fit || 'perfect');

    if (modal) modal.classList.remove('hidden');
  }

  function closeConditionModal() {
    const modal = document.getElementById('itemConditionModal');
    if (modal) modal.classList.add('hidden');
    state.activeEditingItemId = null;
  }

  function deleteCurrentModalGarment() {
    const itemId = state.activeEditingItemId;
    if (!itemId) return;
    const item = WARDROBE_ITEMS.find(i => i.id === itemId) || (state.wardrobe && state.wardrobe.find(i => i.id === itemId));
    if (!item) return;

    const ok = window.confirm(`Permanently remove "${item.name}" from your wardrobe?`);
    if (!ok) return;

    closeConditionModal();
    deleteWardrobeItem(itemId, false);
  }

  function selectModalCondition(cond) {
    state.modalCondition = cond;
    const btnClean = document.getElementById('btnCondClean');
    const btnDirty = document.getElementById('btnCondDirty');

    if (btnClean && btnDirty) {
      btnClean.classList.toggle('active', cond === 'clean');
      btnDirty.classList.toggle('active', cond === 'dirty');
    }
  }

  function selectModalFit(fit) {
    state.modalFit = fit;
    const btnTight = document.getElementById('btnFitTight');
    const btnPerfect = document.getElementById('btnFitPerfect');
    const btnLoose = document.getElementById('btnFitLoose');

    if (btnTight && btnPerfect && btnLoose) {
      btnTight.classList.toggle('active', fit === 'tight');
      btnPerfect.classList.toggle('active', fit === 'perfect');
      btnLoose.classList.toggle('active', fit === 'loose');
    }
  }

  function saveModalConditionChanges() {
    if (!state.activeEditingItemId) return;
    const item = WARDROBE_ITEMS.find(i => i.id === state.activeEditingItemId);
    if (item) {
      item.condition = state.modalCondition;
      item.fit = state.modalFit;

      persistWardrobe();
      showToast(`Updated "${item.name}": ${item.condition === 'clean' ? '✨ Clean' : '🧺 In Laundry'}, ${item.fit} fit`);
    }
    closeConditionModal();
    _wardrobeGridDirty = true;
    renderWardrobeGrid();
    updateStylistWardrobeStats();
  }

  // =========================================================================
  // COMMUNITY LOOKS & FIT-CHECK SOCIAL FEED ENGINE
  // =========================================================================
  const DEFAULT_COMMUNITY_POSTS = [
    {
      id: 'comm_1',
      title: 'Parisian Sunday Oxford',
      author: 'Camille Laurent',
      handle: '@camille_mode',
      avatar: 'assets/navy_shirt.jpg',
      photo: 'assets/model_tryon_navy.jpg',
      tags: '#Parisian #SmartCasual #NavyMinimal',
      synergy: '98% Synergy',
      likes: 142,
      isLiked: false,
      isSaved: false,
      category: 'for_you',
      topId: 'navy_shirt',
      bottomId: 'beige_chinos',
      shoesId: 'white_sneakers',
      desc: 'Crisp tailored oxford shirt styled with soft pleat chinos. Effortless weekend silhouette.'
    },
    {
      id: 'comm_2',
      title: 'Tokyo Streetwear Tunic',
      author: 'Kenji Sato',
      handle: '@kenji_street',
      avatar: 'assets/cream_kurta.jpg',
      photo: 'assets/model_tryon_kurta.jpg',
      tags: '#StreetAesthetic #EarthTones #Relaxed',
      synergy: '95% Synergy',
      likes: 215,
      isLiked: false,
      isSaved: false,
      category: 'trending',
      topId: 'cream_kurta',
      bottomId: 'dark_denim',
      shoesId: 'black_loafers',
      desc: 'Warm cream linen silhouette layered with deep raw selvedge denim and chunky loafers.'
    },
    {
      id: 'comm_3',
      title: 'Old Money Summer Polo',
      author: 'Julian Rossi',
      handle: '@julian_style',
      avatar: 'assets/terracotta_polo.jpg',
      photo: 'assets/model_tryon_terracotta.jpg',
      tags: '#OldMoney #RivieraVibe #WaffleKnit',
      synergy: '96% Synergy',
      likes: 320,
      isLiked: false,
      isSaved: false,
      category: 'staff_picks',
      topId: 'terracotta_polo',
      bottomId: 'cream_trousers',
      shoesId: 'white_sneakers',
      desc: 'Waffle-knit terracotta polo paired with clean ecru trousers. Mediterranean aesthetic.'
    },
    {
      id: 'comm_4',
      title: 'Nordic Monochrome Linen',
      author: 'Sérén Studio',
      handle: '@seren_official',
      avatar: 'assets/white_linen.jpg',
      photo: 'assets/model_tryon_white.jpg',
      tags: '#Monochrome #CleanFit #LinenVibe',
      synergy: '99% Synergy',
      likes: 450,
      isLiked: false,
      isSaved: false,
      category: 'for_you',
      topId: 'white_linen',
      bottomId: 'grey_trousers',
      shoesId: 'white_sneakers',
      desc: 'Breathable pure white linen with tailored graphite trousers for hot summer styling.'
    },
    {
      id: 'comm_5',
      title: 'Subtle Pleats & Indigo',
      author: 'Elena Moreau',
      handle: '@elena_m',
      avatar: 'assets/indigo_kurti.jpg',
      photo: 'assets/model_tryon_indigo.jpg',
      tags: '#Indigo #PleatedSkirt #ModernArtisan',
      synergy: '94% Synergy',
      likes: 188,
      isLiked: false,
      isSaved: false,
      category: 'latest',
      topId: 'indigo_kurti',
      bottomId: 'dark_skirt',
      shoesId: 'black_loafers',
      desc: 'Structured indigo silhouette over A-line pleated dark skirt with sleek footwear.'
    }
  ];

  let _communityPosts = null;

  function getCommunityPosts() {
    if (_communityPosts) return _communityPosts;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const stored = localStorage.getItem('woobi_community_posts_v1');
        if (stored) {
          _communityPosts = JSON.parse(stored);
          return _communityPosts;
        }
      }
    } catch (e) {
      console.warn('Error loading community posts from localStorage:', e);
    }
    _communityPosts = [...DEFAULT_COMMUNITY_POSTS];
    return _communityPosts;
  }

  function saveCommunityPosts(posts) {
    _communityPosts = posts;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        localStorage.setItem('woobi_community_posts_v1', JSON.stringify(posts));
      }
    } catch (e) {
      console.warn('Error saving community posts:', e);
    }
  }

  function renderCommunityFeed(filterTab = 'for_you') {
    const grid = document.getElementById('communityFeedGrid');
    if (!grid) return;

    state.communityActiveTab = filterTab;
    const allPosts = getCommunityPosts();

    let filtered = allPosts;
    if (filterTab === 'trending') {
      filtered = [...allPosts].sort((a, b) => b.likes - a.likes);
    } else if (filterTab === 'latest') {
      filtered = [...allPosts];
    } else if (filterTab === 'staff_picks') {
      filtered = allPosts.filter(p => p.category === 'staff_picks' || p.likes > 200);
    }

    if (filtered.length === 0) {
      grid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 40px 16px; color: #71717A;">
          <p style="font-size: 1.1rem; margin-bottom: 6px;">✨ Be the first to share a look!</p>
          <p style="font-size: 0.8rem;">Tap "+ Share Fit" above to publish your active mannequin styling.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = filtered.map(post => {
      const isLiked = post.isLiked;
      const isSaved = post.isSaved;

      return `
        <div class="community-post-card" id="post-${post.id}">
          <div class="community-post-img-wrap">
            <img src="${post.photo}" alt="${post.title}" onerror="this.src='assets/navy_shirt.jpg'">
            <div class="community-synergy-pill">${post.synergy || '96% Synergy'}</div>
          </div>
          <div class="community-post-body">
            <div class="community-creator-row">
              <img class="community-avatar-thumb" src="${post.avatar}" alt="${post.author}" onerror="this.src='assets/navy_shirt.jpg'">
              <div>
                <span class="community-creator-name">${post.author}</span>
              </div>
            </div>
            <h4 class="community-post-title">${post.title}</h4>
            <div class="community-post-tags">${post.tags}</div>
            <div class="community-post-actions">
              <button type="button" class="community-action-btn ${isLiked ? 'liked' : ''}" onclick="app.likeCommunityPost('${post.id}')" title="Like Fit">
                <span>${isLiked ? '❤️' : '🤍'}</span>
                <span>${post.likes}</span>
              </button>
              <button type="button" class="community-action-btn" onclick="app.saveCommunityPost('${post.id}')" title="Save Look">
                <span>${isSaved ? '🔖' : '🏷️'}</span>
              </button>
              <button type="button" class="community-tryon-pill-btn" onclick="app.tryOnSpecificOutfit('${post.topId || ''}', '${post.bottomId || ''}', '${post.shoesId || ''}')">
                Try On
              </button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  }

  function filterCommunityTab(tab, btn) {
    const tabsContainer = document.getElementById('communityTabs');
    if (tabsContainer) {
      tabsContainer.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
    }
    if (btn) btn.classList.add('active');
    renderCommunityFeed(tab);
  }

  function likeCommunityPost(postId) {
    const posts = getCommunityPosts();
    const post = posts.find(p => p.id === postId);
    if (!post) return;

    post.isLiked = !post.isLiked;
    post.likes += post.isLiked ? 1 : -1;
    saveCommunityPosts(posts);

    renderCommunityFeed(state.communityActiveTab || 'for_you');
    showToast(post.isLiked ? `❤️ Liked "${post.title}"` : `Unliked "${post.title}"`);
  }

  function saveCommunityPost(postId) {
    const posts = getCommunityPosts();
    const post = posts.find(p => p.id === postId);
    if (!post) return;

    post.isSaved = !post.isSaved;
    saveCommunityPosts(posts);

    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const saved = JSON.parse(localStorage.getItem('woobi_saved_looks') || '[]');
        if (post.isSaved) {
          if (!saved.some(s => s.id === post.id)) {
            saved.push({
              id: post.id,
              name: post.title,
              tags: post.tags,
              date: new Date().toISOString(),
              topId: post.topId,
              bottomId: post.bottomId,
              shoesId: post.shoesId,
              photo: post.photo
            });
          }
        } else {
          const idx = saved.findIndex(s => s.id === post.id);
          if (idx !== -1) saved.splice(idx, 1);
        }
        localStorage.setItem('woobi_saved_looks', JSON.stringify(saved));
      }
    } catch (e) {
      console.warn('Error saving look to user lookbook:', e);
    }

    renderCommunityFeed(state.communityActiveTab || 'for_you');
    showToast(post.isSaved ? `🔖 Saved "${post.title}" to your Lookbook!` : `Removed from Lookbook`);
  }

  function openShareFitModal() {
    const modal = document.getElementById('shareFitCheckModal');
    if (!modal) return;

    const previewImg = document.getElementById('shareFitPreviewImg');
    const outfitName = document.getElementById('shareFitOutfitName');
    const outfitPieces = document.getElementById('shareFitOutfitPieces');

    const topItem = WARDROBE_ITEMS.find(i => isShirt(i) || i.category === 'Tops');
    const botItem = WARDROBE_ITEMS.find(i => isPant(i) || i.category === 'Bottoms');

    if (previewImg && topItem) previewImg.src = topItem.photo || 'assets/model_tryon_navy.jpg';
    if (outfitName) outfitName.textContent = state.activeLook?.name || 'Studio Daily Styling';
    if (outfitPieces) {
      outfitPieces.textContent = `${topItem?.name || 'Oxford Top'} + ${botItem?.name || 'Tailored Pant'}`;
    }

    modal.classList.remove('hidden');
  }

  function closeShareFitModal() {
    const modal = document.getElementById('shareFitCheckModal');
    if (modal) modal.classList.add('hidden');
  }

  function submitCommunityPost() {
    const titleInput = document.getElementById('shareFitTitle');
    const tagsInput = document.getElementById('shareFitTags');

    const title = (titleInput && titleInput.value.trim()) || 'Custom Studio Fit';
    const tags = (tagsInput && tagsInput.value.trim()) || '#CleanAesthetic #WoobiFit #DailyStyle';

    const topItem = WARDROBE_ITEMS.find(i => isShirt(i) || i.category === 'Tops');
    const botItem = WARDROBE_ITEMS.find(i => isPant(i) || i.category === 'Bottoms');
    const shoeItem = WARDROBE_ITEMS.find(i => isShoe(i) || i.category === 'Shoes');

    const newPost = {
      id: 'user_post_' + Date.now(),
      title: title,
      author: (state.userProfile && state.userProfile.name) || 'You',
      handle: '@you',
      avatar: (topItem && topItem.photo) || 'assets/navy_shirt.jpg',
      photo: (topItem && topItem.photo) || 'assets/model_tryon_navy.jpg',
      tags: tags,
      synergy: '99% Perfect Synergy',
      likes: 1,
      isLiked: true,
      isSaved: false,
      category: 'latest',
      topId: topItem?.id || 'navy_shirt',
      bottomId: botItem?.id || 'beige_chinos',
      shoesId: shoeItem?.id || 'white_sneakers',
      desc: `Curated fit check featuring ${topItem?.name || 'Navy Shirt'} and ${botItem?.name || 'Chinos'}.`,
      timestamp: 'Just now'
    };

    const posts = getCommunityPosts();
    posts.unshift(newPost);
    saveCommunityPosts(posts);

    closeShareFitModal();
    if (titleInput) titleInput.value = '';
    if (tagsInput) tagsInput.value = '';

    renderCommunityFeed('latest');
    showToast('🚀 Fit-Check posted to Woobi Community!');
  }

  // =========================================================================
  // FASHION CATEGORIES & TAXONOMY EXPLORATION ENGINE
  // =========================================================================
  const EXPLORE_TAXONOMY = {
    tops: [
      { id: 'all', label: 'All Tops' },
      { id: 'oxford_shirts', label: 'Oxford Shirts' },
      { id: 'linen_shirts', label: 'Linen Shirts' },
      { id: 'polos', label: 'Knitted Polos' },
      { id: 'oversized_tees', label: 'Oversized Tees' },
      { id: 'hoodies', label: 'Hoodies & Sweaters' },
      { id: 'blazers', label: 'Tailored Blazers' }
    ],
    bottoms: [
      { id: 'all', label: 'All Bottoms' },
      { id: 'tailored_chinos', label: 'Pleated Chinos' },
      { id: 'straight_jeans', label: 'Straight Denim' },
      { id: 'pleated_skirts', label: 'Pleated Skirts' },
      { id: 'cargo_pants', label: 'Utility Cargos' },
      { id: 'baggy_denim', label: 'Relaxed Denim' }
    ],
    shoes: [
      { id: 'all', label: 'All Footwear' },
      { id: 'minimal_sneakers', label: 'Court Sneakers' },
      { id: 'leather_loafers', label: 'Penny Loafers' },
      { id: 'chelsea_boots', label: 'Chelsea Boots' },
      { id: 'sandals', label: 'Leather Slides' }
    ],
    accessories: [
      { id: 'all', label: 'All Accessories' },
      { id: 'watches', label: 'Timepieces' },
      { id: 'leather_belts', label: 'Leather Belts' },
      { id: 'sunglasses', label: 'Sunglasses' },
      { id: 'tote_bags', label: 'Canvas Totes' }
    ]
  };

  const EXPLORE_CATALOG = [
    {
      id: 'exp_top_1',
      name: 'Italian Oxford Button-Down',
      category: 'tops',
      subcategory: 'oxford_shirts',
      color: 'Midnight Navy',
      fit: 'Tailored Fit',
      material: '100% Pima Cotton',
      style: 'Smart Casual',
      photo: 'assets/navy_shirt.jpg',
      tryOnTop: 'navy_shirt'
    },
    {
      id: 'exp_top_2',
      name: 'Normandy Pure Flax Linen',
      category: 'tops',
      subcategory: 'linen_shirts',
      color: 'Optic White',
      fit: 'Relaxed Fit',
      material: '100% French Linen',
      style: 'Minimalist',
      photo: 'assets/white_linen.jpg',
      tryOnTop: 'white_linen'
    },
    {
      id: 'exp_top_3',
      name: 'Terracotta Waffle Knit Polo',
      category: 'tops',
      subcategory: 'polos',
      color: 'Earthy Terracotta',
      fit: 'Resort Fit',
      material: 'Waffle-Weave Cotton',
      style: 'Old Money',
      photo: 'assets/terracotta_polo.jpg',
      tryOnTop: 'terracotta_polo'
    },
    {
      id: 'exp_top_4',
      name: 'Artisanal Slub Short Kurta',
      category: 'tops',
      subcategory: 'linen_shirts',
      color: 'Cream Oatmeal',
      fit: 'Boxy Silhouette',
      material: 'Raw Slub Cotton',
      style: 'Contemporary',
      photo: 'assets/cream_kurta.jpg',
      tryOnTop: 'cream_kurta'
    },
    {
      id: 'exp_top_5',
      name: 'Deep Handloom Indigo Tunic',
      category: 'tops',
      subcategory: 'oxford_shirts',
      color: 'Deep Indigo',
      fit: 'Structured',
      material: 'Organic Indigo Dye',
      style: 'Artisan',
      photo: 'assets/indigo_kurti.jpg',
      tryOnTop: 'indigo_kurti'
    },
    {
      id: 'exp_top_6',
      name: 'Burgundy Everyday Poplin',
      category: 'tops',
      subcategory: 'oxford_shirts',
      color: 'Rich Maroon',
      fit: 'Modern Slim',
      material: 'Crisp Poplin',
      style: 'Everyday',
      photo: 'assets/maroon_top.jpg',
      tryOnTop: 'maroon_top'
    },
    {
      id: 'exp_bot_1',
      name: 'Single-Pleat Tailored Chinos',
      category: 'bottoms',
      subcategory: 'tailored_chinos',
      color: 'Warm Beige',
      fit: 'Tapered Ankle',
      material: 'Stretch Twill Blend',
      style: 'Smart Casual',
      photo: 'assets/beige_chinos.jpg',
      tryOnBottom: 'beige_chinos'
    },
    {
      id: 'exp_bot_2',
      name: '13.5oz Raw Selvedge Denim',
      category: 'bottoms',
      subcategory: 'straight_jeans',
      color: 'Raw Dark Indigo',
      fit: 'Classic Straight',
      material: 'Japanese Shuttle-Loom Denim',
      style: 'Heritage',
      photo: 'assets/dark_denim.jpg',
      tryOnBottom: 'dark_denim'
    },
    {
      id: 'exp_bot_3',
      name: 'High-Waist Pleated Midi Skirt',
      category: 'bottoms',
      subcategory: 'pleated_skirts',
      color: 'Obsidian Black',
      fit: 'A-Line Flowing',
      material: 'Fine Wool Twill',
      style: 'Contemporary Minimal',
      photo: 'assets/dark_skirt.jpg',
      tryOnBottom: 'dark_skirt'
    },
    {
      id: 'exp_bot_4',
      name: 'Graphite Formal Wool Trousers',
      category: 'bottoms',
      subcategory: 'tailored_chinos',
      color: 'Heather Charcoal',
      fit: 'Tailored Straight',
      material: 'Tropical Wool',
      style: 'Executive',
      photo: 'assets/grey_trousers.jpg',
      tryOnBottom: 'grey_trousers'
    },
    {
      id: 'exp_bot_5',
      name: 'Relaxed Ecru Pleated Slacks',
      category: 'bottoms',
      subcategory: 'tailored_chinos',
      color: 'Off-White Ecru',
      fit: 'Relaxed Drape',
      material: 'Cotton Linen Blend',
      style: 'Resort',
      photo: 'assets/cream_trousers.jpg',
      tryOnBottom: 'cream_trousers'
    },
    {
      id: 'exp_shoe_1',
      name: 'Minimal Italian Calfskin Sneaker',
      category: 'shoes',
      subcategory: 'minimal_sneakers',
      color: 'Chalk White',
      fit: 'Low-Top Tennis',
      material: 'Full-Grain Italian Calfskin',
      style: 'Clean Luxe',
      photo: 'assets/white_sneakers.jpg',
      tryOnShoes: 'white_sneakers'
    },
    {
      id: 'exp_shoe_2',
      name: 'Burnished Penny Loafer',
      category: 'shoes',
      subcategory: 'leather_loafers',
      color: 'Onyx Black',
      fit: 'Classic Moccasin',
      material: 'Hand-Polished Box Calf',
      style: 'Timeless',
      photo: 'assets/black_loafers.jpg',
      tryOnShoes: 'black_loafers'
    },
    {
      id: 'exp_acc_1',
      name: 'Brushed Steel Minimal Watch',
      category: 'accessories',
      subcategory: 'watches',
      color: 'Silver Brushed',
      fit: '38mm Case',
      material: 'Sapphire Crystal & 316L Steel',
      style: 'Refined',
      photo: 'assets/terracotta_polo.jpg',
      tryOnAccessory: 'silver_watch'
    },
    {
      id: 'exp_acc_2',
      name: 'Full-Grain Stitchless Belt',
      category: 'accessories',
      subcategory: 'leather_belts',
      color: 'Espresso Brown',
      fit: '32mm Dress Width',
      material: 'Vegetable-Tanned Bridle Leather',
      style: 'Essential',
      photo: 'assets/navy_shirt.jpg',
      tryOnAccessory: 'leather_belt'
    }
  ];

  function switchExploreCat(cat = 'tops', btn) {
    state.exploreActiveCategory = cat;
    const catTabs = document.getElementById('exploreCatTabs');
    if (catTabs) {
      catTabs.querySelectorAll('.cat-pill').forEach(p => p.classList.remove('active'));
    }
    if (btn) btn.classList.add('active');

    renderExploreSubcats(cat);
    renderExploreGrid(cat, 'all', '');
  }

  function renderExploreSubcats(cat) {
    const container = document.getElementById('exploreSubcatChips');
    if (!container) return;

    const subcats = EXPLORE_TAXONOMY[cat] || EXPLORE_TAXONOMY.tops;
    state.exploreActiveSubcat = 'all';

    container.innerHTML = subcats.map(sub => `
      <button class="explore-subcat-chip ${sub.id === 'all' ? 'active' : ''}" onclick="app.selectExploreSubcat('${sub.id}', this)">
        ${sub.label}
      </button>
    `).join('');
  }

  function selectExploreSubcat(subcatId, btn) {
    state.exploreActiveSubcat = subcatId;
    const container = document.getElementById('exploreSubcatChips');
    if (container) {
      container.querySelectorAll('.explore-subcat-chip').forEach(c => c.classList.remove('active'));
    }
    if (btn) btn.classList.add('active');

    const searchInput = document.getElementById('exploreSearchInput');
    const query = searchInput ? searchInput.value : '';
    renderExploreGrid(state.exploreActiveCategory || 'tops', subcatId, query);
  }

  function onExploreSearch(query) {
    renderExploreGrid(state.exploreActiveCategory || 'tops', state.exploreActiveSubcat || 'all', query);
  }

  function renderExploreGrid(cat = 'tops', subcat = 'all', query = '') {
    const grid = document.getElementById('exploreCatalogGrid');
    if (!grid) return;

    const q = (query || '').toLowerCase().trim();
    let items = EXPLORE_CATALOG.filter(item => {
      const matchCat = item.category === cat;
      const matchSub = subcat === 'all' || item.subcategory === subcat;
      const matchQuery = !q || (
        item.name.toLowerCase().includes(q) ||
        item.color.toLowerCase().includes(q) ||
        item.material.toLowerCase().includes(q) ||
        item.style.toLowerCase().includes(q)
      );
      return matchCat && matchSub && matchQuery;
    });

    if (items.length === 0) {
      grid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 40px 16px; color: #71717A;">
          <p style="font-size: 1.1rem; margin-bottom: 4px;">🔍 No matching items found</p>
          <p style="font-size: 0.8rem;">Try searching for other fabrics, colors, or subcategories.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = items.map(item => {
      const alreadyInWardrobe = WARDROBE_ITEMS.some(w => w.name.toLowerCase() === item.name.toLowerCase());

      return `
        <div class="explore-card">
          <div class="explore-card-img-wrap">
            <img src="${item.photo}" alt="${item.name}" onerror="this.src='assets/navy_shirt.jpg'">
            ${alreadyInWardrobe ? '<span class="explore-badge-wardrobe">In Wardrobe</span>' : ''}
          </div>
          <div class="explore-card-body">
            <h4 class="explore-card-title">${item.name}</h4>
            <span class="explore-card-sub">${item.color} · ${item.material}</span>
            <span style="font-size: 0.68rem; color: #3F4E40; font-weight: 600;">${item.fit}</span>
            <button type="button" class="explore-card-tryon-btn" onclick="app.tryOnExploreItem('${item.id}')">
              <span>✨</span> Try On in 3D
            </button>
            <button type="button" style="margin-top: 4px; width: 100%; border: 1px solid #D4D4D8; background: #FFFFFF; color: #27272A; font-size: 0.70rem; font-weight: 600; padding: 5px; border-radius: 6px; cursor: pointer;" onclick="app.addExploreItemToWardrobe('${item.id}')">
              ${alreadyInWardrobe ? '✓ Saved in Wardrobe' : '+ Add to Wardrobe'}
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  function tryOnExploreItem(itemId) {
    const item = EXPLORE_CATALOG.find(i => i.id === itemId);
    if (!item) return;

    if (item.tryOnTop) {
      tryOnSpecificOutfit(item.tryOnTop, null, null);
    } else if (item.tryOnBottom) {
      tryOnSpecificOutfit(null, item.tryOnBottom, null);
    } else if (item.tryOnShoes) {
      tryOnSpecificOutfit(null, null, item.tryOnShoes);
    } else {
      goToScreen('today');
    }
    showToast(`✨ Equipping "${item.name}" in 3D Studio...`);
  }

  function addExploreItemToWardrobe(itemId) {
    const item = EXPLORE_CATALOG.find(i => i.id === itemId);
    if (!item) return;

    const exists = WARDROBE_ITEMS.some(w => w.name.toLowerCase() === item.name.toLowerCase());
    if (exists) {
      showToast(`"${item.name}" is already in your wardrobe!`);
      return;
    }

    const catMapping = {
      tops: 'Tops',
      bottoms: 'Bottoms',
      shoes: 'Shoes',
      accessories: 'Accessories'
    };

    const newGarment = {
      id: 'wardrobe_' + item.id,
      name: item.name,
      category: catMapping[item.category] || 'Tops',
      fit: item.fit?.toLowerCase().includes('relaxed') ? 'loose' : 'perfect',
      condition: 'clean',
      photo: item.photo,
      color: item.color,
      fabric: item.material,
      style: item.style
    };

    WARDROBE_ITEMS.unshift(newGarment);
    persistWardrobe();
    updateWardrobeCounts();
    renderExploreGrid(state.exploreActiveCategory || 'tops', state.exploreActiveSubcat || 'all', '');
    showToast(`🎉 Added "${item.name}" to your Wardrobe!`);
  }

  // =========================================================================
  // 7. SWAP AN ITEM INTERACTION
  // =========================================================================
  function renderSwapGrid(slot = state.activeSwapSlot || 'footwear') {
    const grid = document.getElementById('swapGrid');
    if (!grid) return;

    const normSlot = (slot || 'footwear').toLowerCase().trim();
    const isTop = normSlot === 'top' || normSlot === 'shirts' || normSlot === 'shirt';
    const isBot = normSlot === 'bottom' || normSlot === 'pants' || normSlot === 'pant' || normSlot === 'trousers';
    const isFoot = normSlot === 'footwear' || normSlot === 'shoes' || normSlot === 'shoe';
    const isAcc = normSlot === 'accessory' || normSlot === 'accessories';

    let candidateItems = WARDROBE_ITEMS.filter(item => {
      if (isTop) return isShirt(item) || (item.category || '').toLowerCase() === 'tops';
      if (isBot) return isPant(item) || (item.category || '').toLowerCase() === 'bottoms';
      if (isFoot) return isShoe(item) || (item.category || '').toLowerCase() === 'shoes';
      if (isAcc) return isAccessory(item) || (item.category || '').toLowerCase() === 'accessories';
      return false;
    });

    // Subtitle indicates "Only available items" - prefer clean items
    const cleanItems = candidateItems.filter(item => item.condition !== 'dirty');
    const items = cleanItems.length > 0 ? cleanItems : candidateItems;

    grid.innerHTML = '';

    if (items.length === 0) {
      grid.innerHTML = `
        <div class="wardrobe-empty-state" style="grid-column: 1 / -1; padding: 24px 12px; text-align: center;">
          <span class="empty-icon" style="font-size: 2rem;">${isTop ? '👕' : (isBot ? '👖' : (isAcc ? '⌚' : '👟'))}</span>
          <h3 style="font-size: 0.95rem; margin: 8px 0 4px;">No items found</h3>
          <p style="font-size: 0.8rem; color: var(--text-muted); margin-bottom: 12px;">Add more garments to your wardrobe to swap.</p>
          <button class="btn-olive-primary" style="font-size: 0.8rem; padding: 6px 14px; width: auto;" onclick="app.openClothingCaptureMenu()">
            + Add garment
          </button>
        </div>
      `;
      state.selectedSwapChoice = null;
      return;
    }

    // Determine current item name in outfit if possible
    const look = LOOKS_DATA[state.currentLookIndex];
    let currentItemName = '';
    let currentItemPhoto = '';
    if (look) {
      if (isTop) {
        currentItemName = (look.top?.name || '').toLowerCase();
        currentItemPhoto = look.top?.photo || '';
      } else if (isBot) {
        currentItemName = (look.bottom?.name || '').toLowerCase();
        currentItemPhoto = look.bottom?.photo || '';
      } else if (isFoot) {
        currentItemName = (look.footwear?.name || '').toLowerCase();
        currentItemPhoto = look.footwear?.photo || '';
      } else if (isAcc) {
        currentItemName = (look.accessory?.name || '').toLowerCase();
        currentItemPhoto = look.accessory?.photo || '';
      }
    }

    // Select the currently equipped item if found in list, else default to the first item
    let selectedItem = items.find(i =>
      (currentItemName && i.name.toLowerCase() === currentItemName) ||
      (currentItemPhoto && i.photo === currentItemPhoto)
    ) || items[0];

    state.selectedSwapChoice = {
      id: selectedItem.id,
      name: selectedItem.name,
      photo: selectedItem.photo
    };

    const checkSvg = `
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    `;

    items.forEach(item => {
      const isSelected = item.id === selectedItem.id;
      const card = document.createElement('div');
      card.className = `swap-card ${isSelected ? 'selected' : ''}`;
      card.onclick = function () {
        selectSwapOption(item.id, item.name, item.photo, this);
      };

      card.innerHTML = `
        <div class="swap-img-box">
          <img src="${item.photo}" alt="${item.name}" onerror="this.src='assets/navy_shirt.jpg'">
          <div class="choice-checkbox ${isSelected ? 'checked' : ''}">
            ${isSelected ? checkSvg : ''}
          </div>
        </div>
        <span class="swap-title">${item.name}</span>
      `;

      grid.appendChild(card);
    });
  }

  function openSwapScreen(slot) {
    state.activeSwapSlot = slot;
    const normSlot = (slot || 'footwear').toLowerCase().trim();
    const title = document.getElementById('swapHeaderTitle');
    const confirmBtn = document.getElementById('confirmSwapBtn');

    if (title) {
      if (normSlot === 'top' || normSlot === 'shirts' || normSlot === 'shirt') title.textContent = 'Choose a different top';
      else if (normSlot === 'bottom' || normSlot === 'pants' || normSlot === 'pant' || normSlot === 'trousers') title.textContent = 'Choose different trousers';
      else if (normSlot === 'accessory' || normSlot === 'accessories') title.textContent = 'Choose a different accessory';
      else title.textContent = 'Choose different shoes';
    }

    if (confirmBtn) {
      if (normSlot === 'top' || normSlot === 'shirts' || normSlot === 'shirt') confirmBtn.textContent = 'Use this top';
      else if (normSlot === 'bottom' || normSlot === 'pants' || normSlot === 'pant' || normSlot === 'trousers') confirmBtn.textContent = 'Use these trousers';
      else if (normSlot === 'accessory' || normSlot === 'accessories') confirmBtn.textContent = 'Use this accessory';
      else confirmBtn.textContent = 'Use these shoes';
    }

    renderSwapGrid(slot);
    goToScreen('swap-item');
  }

  function selectSwapOption(id, name, photo, cardEl) {
    document.querySelectorAll('#swapGrid .swap-card').forEach(c => {
      c.classList.remove('selected');
      const chk = c.querySelector('.choice-checkbox');
      if (chk) {
        chk.classList.remove('checked');
        chk.innerHTML = '';
      }
    });

    if (cardEl) {
      cardEl.classList.add('selected');
      const chk = cardEl.querySelector('.choice-checkbox');
      if (chk) {
        chk.classList.add('checked');
        chk.innerHTML = `
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        `;
      }
    }

    state.selectedSwapChoice = { id, name, photo };
  }

  function confirmSwap() {
    const slot = state.activeSwapSlot || 'footwear';
    const choice = state.selectedSwapChoice;

    if (!choice) {
      showToast('Please select an item to swap');
      return;
    }

    const normSlot = (slot || 'footwear').toLowerCase().trim();
    const isTop = normSlot === 'top' || normSlot === 'shirts' || normSlot === 'shirt';
    const isBot = normSlot === 'bottom' || normSlot === 'pants' || normSlot === 'pant' || normSlot === 'trousers';
    const isFoot = normSlot === 'footwear' || normSlot === 'shoes' || normSlot === 'shoe';
    const isAcc = normSlot === 'accessory' || normSlot === 'accessories';

    const look = LOOKS_DATA[state.currentLookIndex];
    if (look) {
      if (isTop) {
        look.top = { ...look.top, name: choice.name, photo: choice.photo, condition: 'clean', fit: 'perfect' };
        const choiceLower = (choice.name || '').toLowerCase();
        if (choiceLower.includes('linen')) {
          look.modelPhoto = 'assets/model_tryon_linen.jpg';
        } else if (choiceLower.includes('kurta') || choiceLower.includes('kurti')) {
          look.modelPhoto = 'assets/model_tryon_kurta.jpg';
        } else if (choiceLower.includes('maroon')) {
          look.modelPhoto = 'assets/model_tryon_maroon.jpg';
        } else if (choiceLower.includes('navy')) {
          look.modelPhoto = 'assets/model_tryon_navy.jpg';
        }
      } else if (isBot) {
        look.bottom = { ...look.bottom, name: choice.name, photo: choice.photo, condition: 'clean', fit: 'perfect' };
      } else if (isFoot) {
        look.footwear = { ...look.footwear, name: choice.name, photo: choice.photo, condition: 'clean', fit: 'perfect' };
      } else if (isAcc) {
        look.accessory = { ...look.accessory, name: choice.name, photo: choice.photo, condition: 'clean', fit: 'perfect' };
      }
      renderCurrentLook();
    }

    // Direct DOM fallback updates
    if (isTop) {
      const qTop = document.getElementById('quadImgTop');
      const detTop = document.getElementById('detImgTop');
      const readyTop = document.getElementById('readyImgTop');
      const rowThumb = document.getElementById('rowThumbTop');
      const rowName = document.getElementById('rowNameTop');
      if (qTop) qTop.src = choice.photo;
      if (detTop) detTop.src = choice.photo;
      if (readyTop) readyTop.src = choice.photo;
      if (rowThumb) rowThumb.src = choice.photo;
      if (rowName) rowName.textContent = choice.name;
    } else if (isBot) {
      const qBot = document.getElementById('quadImgBot');
      const detBot = document.getElementById('detImgBot');
      const readyBot = document.getElementById('readyImgBot');
      const rowThumb = document.getElementById('rowThumbBot');
      const rowName = document.getElementById('rowNameBot');
      if (qBot) qBot.src = choice.photo;
      if (detBot) detBot.src = choice.photo;
      if (readyBot) readyBot.src = choice.photo;
      if (rowThumb) rowThumb.src = choice.photo;
      if (rowName) rowName.textContent = choice.name;
    } else if (isFoot) {
      const qShoe = document.getElementById('quadImgShoe');
      const detShoe = document.getElementById('detImgShoe');
      const readyShoe = document.getElementById('readyImgShoe');
      const rowThumb = document.getElementById('rowThumbShoe');
      const rowName = document.getElementById('rowNameShoe');
      if (qShoe) qShoe.src = choice.photo;
      if (detShoe) detShoe.src = choice.photo;
      if (readyShoe) readyShoe.src = choice.photo;
      if (rowThumb) rowThumb.src = choice.photo;
      if (rowName) rowName.textContent = choice.name;
    } else if (isAcc) {
      const qAcc = document.getElementById('quadImgAcc');
      const detAcc = document.getElementById('detImgAcc');
      const readyAcc = document.getElementById('readyImgAcc');
      if (qAcc) qAcc.src = choice.photo;
      if (detAcc) detAcc.src = choice.photo;
      if (readyAcc) readyAcc.src = choice.photo;
    }

    const slotLabel = isTop ? 'top' : (isBot ? 'trousers' : (isFoot ? 'shoes' : 'accessory'));
    showToast(`Swapped ${slotLabel} to ${choice.name}`);
    goToScreen('outfit-details');
  }

  // =========================================================================
  // 8. OUTFIT DECISION ACTIONS (MARK AS WORN / SAVE FOR LATER)
  // =========================================================================
  function markAsWorn() {
    state.wearHistoryCount++;
    persistWearHistory();
    showToast('✓ Great choice! Added to your wear history.');
    setTimeout(() => goToScreen('outfit-ready'), 600);
  }

  function saveForLater() {
    showToast('🔖 Saved outfit for your next occasion.');
    goToScreen('saved');
  }

  function toggleBookmarkCurrent() {
    const look = LOOKS_DATA[state.currentLookIndex];
    if (!look) return;
    if (state.savedBookmarks.has(look.id)) {
      state.savedBookmarks.delete(look.id);
      showToast('Removed outfit from saved looks');
    } else {
      state.savedBookmarks.add(look.id);
      showToast('🔖 Saved outfit to your collection');
    }

    persistBookmarks();
  }

  function toggleStyleChoice(cardEl) {
    cardEl.classList.toggle('selected');
    const check = cardEl.querySelector('.choice-checkbox') || cardEl.querySelector('.style-choice-checkbox');
    if (check) check.classList.toggle('checked');
  }

  function handleCreateAccount() {
    const nameInput = document.querySelector('#screen-create-account input[type="text"]');
    const emailInput = document.querySelector('#screen-create-account input[type="email"]');
    const name = nameInput ? nameInput.value.trim() : 'Alex Taylor';
    const email = emailInput ? emailInput.value.trim() : 'alex.taylor@email.com';

    state.userProfile = Object.assign(state.userProfile || {}, {
      name,
      email,
      isAuthenticated: true,
      registeredAt: new Date().toISOString()
    });

    try {
      localStorage.setItem('woobi_user_profile', JSON.stringify(state.userProfile));
      localStorage.setItem('woobi_auth_token', `tok_${Date.now()}`);
    } catch (_) {}

    showToast(`✓ Welcome to Woobi, ${name}! Let's personalize your style.`);
    goToScreen('style-pref');
  }

  function saveStylePreferencesAndContinue() {
    const selectedCards = document.querySelectorAll('#screen-style-pref .style-card.selected');
    const selectedStyles = Array.from(selectedCards).map(c => {
      const lbl = c.querySelector('.style-name-label');
      return lbl ? lbl.textContent.trim() : '';
    }).filter(Boolean);

    const activeOccasions = Array.from(document.querySelectorAll('#prefOccasionRow .pill-chip.active')).map(c => c.textContent.replace('✓', '').trim());

    if (!state.userProfile) state.userProfile = {};
    state.userProfile.stylePreferences = {
      styles: selectedStyles.length > 0 ? selectedStyles : ['Casual', 'Minimal'],
      occasions: activeOccasions.length > 0 ? activeOccasions : ['Everyday', 'Office']
    };

    try {
      localStorage.setItem('woobi_user_style_pref', JSON.stringify(state.userProfile.stylePreferences));
    } catch (_) {}

    showToast(`✨ Style profile saved! Personalizing your AI wardrobe...`);
    goToScreen('add-wardrobe');
  }

  function simulateUpload() {
    showToast('Analyzing your garment photo...');
    setTimeout(() => {
      goToScreen('review-item');
    }, 1200);
  }

  function saveReviewedItem() {
    _wardrobeGridDirty = true;
    showToast('✓ Navy shirt added to your wardrobe!');
    setTimeout(() => {
      goToScreen('today');
    }, 800);
  }

  // =========================================================================
  // 9. PROFILE, SETTINGS & UTILITIES (PHASE 6 MODULAR SETTINGS SUITE)
  // =========================================================================
  let _settingsManagerInstance = null;
  function getSettingsManager() {
    if (_settingsManagerInstance) return _settingsManagerInstance;
    if (typeof window !== 'undefined' && window.WoobiSettings && typeof window.WoobiSettings.createSettings === 'function') {
      const store = (typeof window !== 'undefined' && window.woobiStore) ? window.woobiStore : null;
      const studio = (typeof window !== 'undefined' && (window.Studio3D || window.studio3d)) ? (window.Studio3D || window.studio3d) : null;
      _settingsManagerInstance = window.WoobiSettings.createSettings(store, studio);
      window.woobiSettings = _settingsManagerInstance;
      return _settingsManagerInstance;
    }
    return null;
  }

  function selectPlan(planType) {
    state.currentPlan = planType;
    document.querySelectorAll('.pricing-option-card').forEach(card => card.classList.remove('selected'));
    const target = planType === 'annual' ? document.getElementById('planAnnual') : document.getElementById('planMonthly');
    if (target) target.classList.add('selected');
    const sm = getSettingsManager();
    if (sm && sm.account) {
      sm.account.updateSubscription(planType, state.isPremium);
    }
  }

  function activatePremium() {
    state.isPremium = true;
    showToast('🎉 Welcome to Woobi Premium! All features unlocked.');
    const sm = getSettingsManager();
    if (sm && sm.account) {
      sm.account.updateSubscription(state.currentPlan, true);
    }
    setTimeout(() => goToScreen('today'), 800);
  }

  // =========================================================================
  // WOOBI PREMIUM SUBSCRIPTION & STYLE HINT ORCHESTRATION
  // =========================================================================
  function openStyleHint() {
    if (state.currentScreen !== 'today') {
      goToScreen('today');
    }
    serenOpenStylingReview();
  }

  function selectSubscriptionPlan(planId) {
    if (planId === 'free') {
      showToast('You are currently on the Free Forever plan.');
      return;
    }
    openUpgradeConfirmation(planId);
  }

  const PLAN_PRICING = {
    free: {
      yearly: { sym: '₹', amount: '0', cadence: '', period: '', offer: 'Forever free', num: 0 },
      monthly: { sym: '₹', amount: '0', cadence: '', period: '', offer: 'Forever free', num: 0 },
      lifetime: { sym: '₹', amount: '0', cadence: '', period: '', offer: 'Forever free', num: 0 }
    },
    basic: {
      yearly: { sym: '₹', amount: '1,740', cadence: '/ year', period: '/ yr', offer: '2 months free • Save ₹348', num: 1740 },
      monthly: { sym: '₹', amount: '174', cadence: '/ month', period: '/ mo', offer: 'Standard monthly', num: 174 },
      lifetime: { sym: '₹', amount: '8,763', cadence: 'once', period: 'once', offer: 'Lifetime access • Pay once', num: 8763 }
    },
    pro: {
      yearly: { sym: '₹', amount: '3,870', cadence: '/ year', period: '/ yr', offer: '2 months free • Save ₹774', num: 3870 },
      monthly: { sym: '₹', amount: '387', cadence: '/ month', period: '/ mo', offer: 'VIP monthly', num: 387 },
      lifetime: { sym: '₹', amount: '15,397', cadence: 'once', period: 'once', offer: 'Lifetime VIP • Pay once', num: 15397 }
    }
  };

  function openUpgradeConfirmation(planId) {
    state.pendingUpgradePlan = planId;
    const modal = document.getElementById('subUpgradeModal');
    if (!modal) return;

    const cycle = state.billingCycle || 'yearly';
    const pricing = (PLAN_PRICING[planId] && PLAN_PRICING[planId][cycle]) || PLAN_PRICING.pro.yearly;

    const titleEl = document.getElementById('subModalTitle');
    const badgeEl = document.getElementById('subModalBadge');
    const nameEl = document.getElementById('subModalPlanName');
    const priceEl = document.getElementById('subModalPrice');
    const cadenceEl = modal.querySelector('.modal-cad');
    const bulletsEl = document.getElementById('subModalBullets');

    if (planId === 'basic') {
      if (titleEl) titleEl.textContent = 'Upgrade to Woobi Standard';
      if (badgeEl) badgeEl.textContent = 'MOST POPULAR';
      if (nameEl) nameEl.textContent = 'Woobi Standard';
      if (priceEl) priceEl.textContent = pricing.amount;
      if (cadenceEl) cadenceEl.textContent = pricing.cadence || 'billed yearly';
      if (bulletsEl) {
        bulletsEl.innerHTML = `
          <li><span class="check-bullet">✓</span> Personalized outfit recommendations</li>
          <li><span class="check-bullet">✓</span> Curated brand discounts</li>
          <li><span class="check-bullet">✓</span> Virtual try-on tools</li>
          <li><span class="check-bullet">✓</span> Digital wardrobe organizer & daily style feeds</li>
          <li><span class="check-bullet">✓</span> Ad-free experience</li>
        `;
      }
    } else {
      if (titleEl) titleEl.textContent = 'Upgrade to Woobi Pro 👑';
      if (badgeEl) badgeEl.textContent = 'VIP COUTURE ACCESS';
      if (nameEl) nameEl.textContent = 'Woobi Pro';
      if (priceEl) priceEl.textContent = pricing.amount;
      if (cadenceEl) cadenceEl.textContent = pricing.cadence || 'billed yearly';
      if (bulletsEl) {
        bulletsEl.innerHTML = `
          <li><span class="check-bullet gold">✓</span> 1-on-1 dedicated stylist</li>
          <li><span class="check-bullet gold">✓</span> Early access to exclusive collections</li>
          <li><span class="check-bullet gold">✓</span> Priority shipping & returns</li>
          <li><span class="check-bullet gold">✓</span> Limitless 3D Virtual Studio try-on</li>
          <li><span class="check-bullet gold">✓</span> Advanced occasion & color palette generator</li>
          <li><span class="check-bullet gold">✓</span> Unlimited saved looks & VIP support</li>
        `;
      }
    }

    modal.classList.remove('hidden');
  }

  function closeUpgradeConfirmation() {
    const modal = document.getElementById('subUpgradeModal');
    if (!modal) return;
    modal.classList.add('hidden');
  }

  function confirmPlanPreference() {
    const plan = state.pendingUpgradePlan || 'pro';
    const cycle = state.billingCycle || 'yearly';
    state.selectedPlanPreference = plan;
    state.isPremium = true;
    state.currentPlan = plan;
    if (typeof saveState === 'function') saveState();
    closeUpgradeConfirmation();

    const planLabel = plan === 'pro' ? 'Woobi Pro 👑' : 'Woobi Basic';
    showToast(`🎉 Activated ${planLabel}! Unlimited 3D Wardrobe & VIP Stylist Unlocked.`);

    updateSubscriptionUI();
    updateProfileScreenData();
  }

  function toggleFaq(element) {
    if (!element) return;
    element.classList.toggle('open');
  }

  function updateSubscriptionUI() {
    const current = state.isPremium ? (state.currentPlan || 'pro') : 'free';
    const cycle = state.billingCycle || 'yearly';

    // Update active tab & sliding glider on cadence switcher
    const pill = document.getElementById('serenCadencePill');
    if (pill) {
      pill.dataset.cycle = cycle;
    }
    const monthlyBtn = document.getElementById('cadenceMonthly');
    const yearlyBtn = document.getElementById('cadenceYearly');
    const lifetimeBtn = document.getElementById('cadenceLifetime');
    if (monthlyBtn) monthlyBtn.classList.toggle('active', cycle === 'monthly');
    if (yearlyBtn) yearlyBtn.classList.toggle('active', cycle === 'yearly');
    if (lifetimeBtn) lifetimeBtn.classList.toggle('active', cycle === 'lifetime');

    // Micro-animation trigger for numbers & offers
    function triggerAnim(el) {
      if (!el) return;
      el.classList.remove('price-animate-pop');
      void el.offsetWidth;
      el.classList.add('price-animate-pop');
    }

    // Update Free price display
    const freeEl = document.getElementById('priceDisplayFree');
    if (freeEl) freeEl.textContent = '₹0';
    const freeOfferEl = document.getElementById('priceOfferFree');
    if (freeOfferEl) freeOfferEl.textContent = 'Forever free';

    // Update Standard (Basic) price display
    const basicEl = document.getElementById('priceDisplayBasic');
    const basicOfferEl = document.getElementById('priceOfferBasic');
    if (basicEl) {
      const basicData = PLAN_PRICING.basic[cycle] || PLAN_PRICING.basic.yearly;
      const periodHtml = basicData.period ? `<span class="seren-price-period" id="pricePeriodBasic">${basicData.period}</span>` : '';
      basicEl.innerHTML = `${basicData.sym}${basicData.amount}${periodHtml}`;
      triggerAnim(basicEl);
      if (basicOfferEl) {
        basicOfferEl.textContent = basicData.offer;
        triggerAnim(basicOfferEl);
      }
    }

    // Update Pro price display
    const proEl = document.getElementById('priceDisplayPro');
    const proOfferEl = document.getElementById('priceOfferPro');
    if (proEl) {
      const proData = PLAN_PRICING.pro[cycle] || PLAN_PRICING.pro.yearly;
      const periodHtml = proData.period ? `<span class="seren-price-period" id="pricePeriodPro">${proData.period}</span>` : '';
      proEl.innerHTML = `${proData.sym}${proData.amount}${periodHtml}`;
      triggerAnim(proEl);
      if (proOfferEl) {
        proOfferEl.textContent = proData.offer;
        triggerAnim(proOfferEl);
      }
    }

    // Interactive card pulse feedback
    const cardBasic = document.getElementById('cardPlanBasic');
    const cardPro = document.getElementById('cardPlanPro');
    if (cardBasic) {
      cardBasic.classList.remove('card-pulse-active');
      void cardBasic.offsetWidth;
      cardBasic.classList.add('card-pulse-active');
    }
    if (cardPro) {
      cardPro.classList.remove('card-pulse-active');
      void cardPro.offsetWidth;
      cardPro.classList.add('card-pulse-active');
    }

    // Update CTA buttons
    const btnFree = document.getElementById('btnPlanFree');
    const btnBasic = document.getElementById('btnPlanBasic');
    const btnPro = document.getElementById('btnPlanPro');

    function setBtnLabel(btn, text, isCurrent) {
      if (!btn) return;
      const textSpan = btn.querySelector('.btn-tier-text');
      if (textSpan) {
        textSpan.textContent = text;
      } else {
        btn.textContent = text;
      }
      btn.disabled = isCurrent;
      btn.classList.toggle('current-plan-btn', isCurrent);
    }

    if (btnFree) {
      setBtnLabel(btnFree, current === 'free' ? 'Current Plan' : 'Get Started', current === 'free');
    }

    if (btnBasic) {
      setBtnLabel(btnBasic, current === 'basic' ? 'Current Plan' : 'Upgrade to Basic', current === 'basic');
    }

    if (btnPro) {
      setBtnLabel(btnPro, current === 'pro' ? 'Current Plan 👑' : 'Get Woobi Pro', current === 'pro');
    }
  }

  function setBillingCycle(cycle) {
    if (state.billingCycle === cycle) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        navigator.vibrate(8);
      }
    } catch (_) {}
    state.billingCycle = cycle;
    updateSubscriptionUI();
  }

  function openLegalModal(docType) {
    if (docType === 'terms') {
      alert('Woobi Terms of Service:\n\n1. Enjoy personal styling, 3D mannequins & daily outfit streaks.\n2. In accordance with safety standards, payment integration is in final development; no charges apply today.\n3. Digital subscriptions renew automatically according to selected billing cycle once live billing launches.');
    } else {
      goToScreen('account-privacy');
    }
  }

  function switchPlanView(planId) {
    const track = document.getElementById('planCardsSliderTrack');
    const pill = document.getElementById('segmentedSlidePill');
    const btnFree = document.getElementById('segBtnFree');
    const btnBasic = document.getElementById('segBtnBasic');
    const btnPro = document.getElementById('segBtnPro');

    const btns = [btnFree, btnBasic, btnPro];
    btns.forEach(b => b && b.classList.remove('active'));

    if (pill) {
      pill.classList.remove('pill-free', 'pill-basic', 'pill-pro');
    }

    if (planId === 'free') {
      if (btnFree) btnFree.classList.add('active');
      if (pill) pill.classList.add('pill-free');
      if (track) track.style.transform = 'translateX(0%)';
    } else if (planId === 'basic') {
      if (btnBasic) btnBasic.classList.add('active');
      if (pill) pill.classList.add('pill-basic');
      if (track) track.style.transform = 'translateX(-33.333333%)';
    } else if (planId === 'pro') {
      if (btnPro) btnPro.classList.add('active');
      if (pill) pill.classList.add('pill-pro');
      if (track) track.style.transform = 'translateX(-66.666666%)';
    }

    updateSubscriptionUI();
  }

  function initPlanSwipeGestures() {
    const viewport = document.getElementById('planCardsViewport');
    if (!viewport || viewport.dataset.swipeInit) return;
    viewport.dataset.swipeInit = 'true';

    let startX = 0;
    const plans = ['free', 'basic', 'pro'];

    viewport.addEventListener('touchstart', (e) => {
      startX = e.changedTouches[0].screenX;
    }, { passive: true });

    viewport.addEventListener('touchend', (e) => {
      const endX = e.changedTouches[0].screenX;
      const diff = startX - endX;
      let activeIndex = 0;
      if (document.getElementById('segBtnBasic')?.classList.contains('active')) activeIndex = 1;
      else if (document.getElementById('segBtnPro')?.classList.contains('active')) activeIndex = 2;

      if (Math.abs(diff) > 40) {
        if (diff > 0 && activeIndex < plans.length - 1) {
          switchPlanView(plans[activeIndex + 1]);
        } else if (diff < 0 && activeIndex > 0) {
          switchPlanView(plans[activeIndex - 1]);
        }
      }
    }, { passive: true });
  }

  function saveProfile() {
    const nameInput = document.getElementById('inputProfileName');
    const emailInput = document.getElementById('inputProfileEmail');
    const name = nameInput ? nameInput.value.trim() : '';
    const email = emailInput ? emailInput.value.trim() : '';
    const sm = getSettingsManager();
    if (sm && sm.account) {
      const result = sm.account.updateProfile({ displayName: name, email: email });
      if (result.success) {
        showToast('✓ Profile successfully updated');
        const nameHeader = document.querySelector('.profile-user-name');
        if (nameHeader) nameHeader.textContent = name;
      } else {
        showToast(`✕ ${result.error || 'Failed to update profile'}`);
      }
    } else {
      showToast('✓ Profile saved');
    }
  }

  function updatePrivacyConsent() {
    const sm = getSettingsManager();
    const analytics = document.getElementById('toggleAnalyticsConsent');
    const crash = document.getElementById('toggleCrashReporting');
    if (sm && sm.privacy) {
      sm.privacy.updateConsent({
        analyticsConsent: analytics ? analytics.checked : false,
        crashReporting: crash ? crash.checked : true
      });
      showToast('✓ Privacy preferences saved');
    }
  }

  function exportUserData() {
    const sm = getSettingsManager();
    showToast('📦 Preparing data export package...');
    setTimeout(() => {
      let exportPayload = null;
      if (sm && sm.privacy) {
        const result = sm.privacy.exportUserData();
        if (result.success) exportPayload = result.data;
      }
      if (!exportPayload) {
        exportPayload = {
          exportedAt: new Date().toISOString(),
          profile: { displayName: 'Suriya', email: 'suriya@example.com' },
          storageMode: 'client_local_only'
        };
      }
      try {
        const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `woobi-user-data-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch (e) {
        console.warn('Could not trigger browser download', e);
      }
      showToast('✓ User data package exported');
    }, 600);
  }

  function clearSavedLooksCache() {
    const sm = getSettingsManager();
    if (sm && sm.privacy) {
      sm.privacy.clearSavedLooksCache();
    }
    showToast('✓ Saved looks cache cleared');
  }

  function clearAvatarPreferencesCache() {
    const sm = getSettingsManager();
    if (sm && sm.privacy) {
      sm.privacy.clearAvatarPreferencesCache();
    }
    showToast('✓ Avatar preferences reset to default');
  }

  function signOut() {
    const sm = getSettingsManager();
    if (sm && sm.account) {
      sm.account.signOut();
    }
    showToast('Signed out of session');
    goToScreen('welcome');
  }

  function setAppTheme(theme) {
    const sm = getSettingsManager();
    if (sm && sm.appearance) {
      sm.appearance.setAppTheme(theme);
    }
    let effectiveTheme = theme;
    if (theme === 'system') {
      effectiveTheme = 'light';
    }
    if (typeof document !== 'undefined') {
      document.body.classList.remove('theme-light', 'theme-dark');
      document.body.classList.add(`theme-${effectiveTheme}`);
      document.body.dataset.theme = effectiveTheme;
    }
    ['btnThemeLight', 'btnThemeDark', 'btnThemeSystem'].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) btn.classList.remove('active');
    });
    const activeBtn = document.getElementById(theme === 'light' ? 'btnThemeLight' : theme === 'dark' ? 'btnThemeDark' : 'btnThemeSystem');
    if (activeBtn) activeBtn.classList.add('active');

    // Bridge with native Android WebView if registered
    if (typeof window !== 'undefined' && window.AndroidBridge && typeof window.AndroidBridge.onThemeChanged === 'function') {
      try { window.AndroidBridge.onThemeChanged(effectiveTheme); } catch (e) {}
    }
    showToast(`Theme switched to ${theme}`);
  }

  function setStudioTheme(theme) {
    const sm = getSettingsManager();
    const studio = (typeof window !== 'undefined' && (window.Studio3D || window.studio3d)) ? (window.Studio3D || window.studio3d) : null;
    if (sm && sm.appearance) {
      sm.appearance.setStudioTheme(theme, studio);
    }

    // 1. Update Appearance Settings Screen Checkmarks
    const checkmarkIds = [
      'checkThemeLuxury', 'checkThemeMediterranean', 'checkThemeNordic', 'checkThemeTerracotta',
      'theme-check-luxury', 'theme-check-nordic', 'theme-check-terracotta'
    ];
    checkmarkIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.textContent = '';
        el.style.display = 'none';
      }
    });

    const activeSettingsCheck = theme === 'luxury-cream' ? 'checkThemeLuxury'
      : theme === 'mediterranean-luxury' ? 'checkThemeMediterranean'
      : theme === 'nordic-minimal' ? 'checkThemeNordic'
      : 'checkThemeTerracotta';
    const targetEl = document.getElementById(activeSettingsCheck);
    if (targetEl) {
      targetEl.textContent = '✓';
      targetEl.style.display = 'inline-block';
    }

    // Legacy fallback checkmark IDs
    const legacyTarget = document.getElementById(theme === 'luxury-cream' ? 'theme-check-luxury' : theme === 'nordic-minimal' ? 'theme-check-nordic' : 'theme-check-terracotta');
    if (legacyTarget) legacyTarget.textContent = '✓';

    // 2. Update 3D Studio In-HUD Dropdown Controls
    const hudItems = [
      { id: 'atmOptLuxury', check: 'checkAtmLuxury', key: 'luxury-cream', name: 'Luxury Cream' },
      { id: 'atmOptMediterranean', check: 'checkAtmMediterranean', key: 'mediterranean-luxury', name: 'Mediterranean' },
      { id: 'atmOptNordic', check: 'checkAtmNordic', key: 'nordic-minimal', name: 'Nordic Minimal' },
      { id: 'atmOptTerracotta', check: 'checkAtmTerracotta', key: 'warm-terracotta', name: 'Warm Terracotta' }
    ];

    let currentDisplayName = 'Luxury Cream';
    hudItems.forEach(item => {
      const optBtn = document.getElementById(item.id);
      const chk = document.getElementById(item.check);
      const isMatch = item.key === theme;
      if (optBtn) {
        if (isMatch) optBtn.classList.add('active');
        else optBtn.classList.remove('active');
      }
      if (chk) {
        chk.style.display = isMatch ? 'inline-flex' : 'none';
      }
      if (isMatch) currentDisplayName = item.name;
    });

    const activeAtmText = document.getElementById('activeAtmosphereText');
    if (activeAtmText) activeAtmText.textContent = currentDisplayName;

    // 3. Update Desktop Right Aside Theme Buttons
    const desktopThemeButtons = [
      { id: 'dtThemeLuxury', key: 'luxury-cream' },
      { id: 'dtThemeMediterranean', key: 'mediterranean-luxury' },
      { id: 'dtThemeNordic', key: 'nordic-minimal' },
      { id: 'dtThemeTerracotta', key: 'warm-terracotta' }
    ];
    desktopThemeButtons.forEach(dt => {
      const b = document.getElementById(dt.id);
      if (b) {
        if (dt.key === theme) b.classList.add('active');
        else b.classList.remove('active');
      }
    });

    showToast(`3D Studio atmosphere set to ${theme}`);
  }

  function toggleAtmosphereDropdown(e) {
    if (e && e.stopPropagation) e.stopPropagation();
    const menu = document.getElementById('atmosphereDropdownMenu');
    const btn = document.getElementById('selectAtmosphereBtn');
    if (!menu) return;
    const isShowing = menu.classList.contains('show') || menu.classList.contains('open');
    if (isShowing) {
      menu.classList.remove('show', 'open');
      if (btn) {
        btn.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      }
    } else {
      menu.classList.add('show', 'open');
      if (btn) {
        btn.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
      // Close mannequin dropdown if open
      const manMenu = document.getElementById('mannequinDropdownMenu');
      const manBtn = document.getElementById('selectMannequinBtn');
      if (manMenu) manMenu.classList.remove('show', 'open');
      if (manBtn) {
        manBtn.classList.remove('open');
        manBtn.setAttribute('aria-expanded', 'false');
      }
    }
  }

  function selectStudioAtmosphere(theme) {
    setStudioTheme(theme);
    const menu = document.getElementById('atmosphereDropdownMenu');
    const btn = document.getElementById('selectAtmosphereBtn');
    if (menu) menu.classList.remove('show', 'open');
    if (btn) {
      btn.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    }
  }

  function setStudioLighting(preset) {
    const sm = getSettingsManager();
    const studio = (typeof window !== 'undefined' && (window.Studio3D || window.studio3d)) ? (window.Studio3D || window.studio3d) : null;
    if (sm && sm.appearance) {
      sm.appearance.setStudioLighting(preset, studio);
    }
    ['btnLightSoft', 'btnLightAtelier', 'btnLightGolden', 'btnLightDramatic', 'btnLightClean'].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) btn.classList.remove('active');
    });
    const map = {
      'editorial_soft': 'btnLightSoft',
      'warm_atelier': 'btnLightAtelier',
      'golden_hour': 'btnLightGolden',
      'dramatic_chiaroscuro': 'btnLightDramatic',
      'high_key_clean': 'btnLightClean'
    };
    const target = document.getElementById(map[preset]);
    if (target) target.classList.add('active');
    showToast(`Studio lighting: ${preset.replace(/_/g, ' ')}`);
  }

  function toggleHighContrast(enabled) {
    const sm = getSettingsManager();
    if (sm && sm.appearance) {
      sm.appearance.toggleHighContrast(enabled);
    }
    showToast(enabled ? 'High contrast enabled' : 'High contrast disabled');
  }

  function resetAppearance() {
    const sm = getSettingsManager();
    const studio = (typeof window !== 'undefined' && (window.Studio3D || window.studio3d)) ? (window.Studio3D || window.studio3d) : null;
    if (sm && sm.appearance) {
      sm.appearance.resetAppearance(studio);
    }
    setAppTheme('light');
    setStudioTheme('luxury-cream');
    setStudioLighting('editorial_soft');
    const toggle = document.getElementById('toggleHighContrast');
    if (toggle) toggle.checked = false;
    showToast('Appearance reset to default');
  }

  function setPerformancePreset(preset) {
    const sm = getSettingsManager();
    const studio = (typeof window !== 'undefined' && (window.Studio3D || window.studio3d)) ? (window.Studio3D || window.studio3d) : null;
    let applied = preset;
    if (sm && sm.performance) {
      applied = sm.performance.setPreset(preset, studio);
    }
    ['btnPerfHigh', 'btnPerfMedium', 'btnPerfLow', 'btnPerfBattery', 'btnPerfAuto'].forEach(id => {
      const btn = document.getElementById(id);
      if (btn) btn.classList.remove('active');
    });
    const map = {
      'high': 'btnPerfHigh',
      'medium': 'btnPerfMedium',
      'low': 'btnPerfLow',
      'battery_saver': 'btnPerfBattery',
      'auto': 'btnPerfAuto'
    };
    const target = document.getElementById(map[preset]);
    if (target) target.classList.add('active');

    if (sm && sm.performance) {
      const current = typeof sm.performance.getSettings === 'function' ? sm.performance.getSettings() : sm.performance.getPerformanceSettings();
      const shadowEl = document.getElementById('toggleShadows');
      if (shadowEl) shadowEl.checked = current.shadows !== 'off';
      const reflEl = document.getElementById('toggleReflections');
      if (reflEl) reflEl.checked = current.reflections !== 'off';
      const idleEl = document.getElementById('toggleIdleMotion');
      if (idleEl) idleEl.checked = current.idleAnimations !== false;
    }
    showToast(`Graphics profile: ${applied}`);
  }

  function toggleShadowQuality(enabled) {
    const sm = getSettingsManager();
    const studio = (typeof window !== 'undefined' && (window.Studio3D || window.studio3d)) ? (window.Studio3D || window.studio3d) : null;
    if (sm && sm.performance) {
      sm.performance.setShadowQuality(enabled ? 'soft' : 'off', studio);
    }
    showToast(enabled ? 'Real-time soft shadows on' : 'Shadows turned off');
  }

  function toggleReflectionQuality(enabled) {
    const sm = getSettingsManager();
    const studio = (typeof window !== 'undefined' && (window.Studio3D || window.studio3d)) ? (window.Studio3D || window.studio3d) : null;
    if (sm && sm.performance) {
      sm.performance.setReflectionQuality(enabled ? 'full' : 'off', studio);
    }
    showToast(enabled ? 'Mirror reflections on' : 'Reflections off');
  }

  function toggleIdleAnimations(enabled) {
    const sm = getSettingsManager();
    const studio = (typeof window !== 'undefined' && (window.Studio3D || window.studio3d)) ? (window.Studio3D || window.studio3d) : null;
    if (sm && sm.performance) {
      sm.performance.toggleIdleAnimations(enabled, studio);
    }
    showToast(enabled ? 'Breathing animations on' : 'Idle animations paused');
  }

  function resetPerformance() {
    const sm = getSettingsManager();
    const studio = (typeof window !== 'undefined' && (window.Studio3D || window.studio3d)) ? (window.Studio3D || window.studio3d) : null;
    if (sm && sm.performance) {
      sm.performance.resetPerformance(studio);
    }
    setPerformancePreset('high');
    showToast('Graphics settings restored to High');
  }

  async function requestNotificationPermission() {
    const sm = getSettingsManager();
    if (sm && sm.notifications) {
      const res = await sm.notifications.requestBrowserPermission();
      showToast(`Notifications permission: ${res.status}`);
      return res;
    }
    return { granted: false, status: 'unsupported' };
  }

  function saveReminderPreferences() {
    const sm = getSettingsManager();
    const reminderToggle = document.getElementById('toggleReminder');
    if (sm && sm.notifications) {
      sm.notifications.setCategoryEnabled('morningOutfits', reminderToggle ? reminderToggle.checked : true);
    }
    showToast('✓ Reminder preferences updated.');
    goToScreen('profile');
  }

  function updateProfileScreenData() {
    const wCountEl = document.getElementById('profileStatWardrobe');
    if (wCountEl && typeof WARDROBE_ITEMS !== 'undefined') {
      wCountEl.textContent = WARDROBE_ITEMS.length;
    }
    const lCountEl = document.getElementById('profileStatLooks');
    if (lCountEl && typeof LOOKS_DATA !== 'undefined') {
      lCountEl.textContent = LOOKS_DATA.length;
    }
    const sCountEl = document.getElementById('profileStatStreak');
    if (sCountEl) {
      let streak = 1;
      if (state.streak && typeof state.streak.currentStreak === 'number') {
        streak = state.streak.currentStreak;
      }
      sCountEl.textContent = `${streak} ${streak === 1 ? 'Day' : 'Days'}`;
    }
    const tierBadge = document.getElementById('profileTierLabel');
    if (tierBadge) {
      tierBadge.innerHTML = state.isPremium 
        ? `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> Woobi Pro`
        : `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg> Free Tier`;
    }
  }

  function exportWardrobe() {
    exportUserData();
  }

  function deleteAccount() {
    goToScreen('delete-account');
  }

  function showHelpSupport() {
    goToScreen('help-support');
  }

  function rotateCropImage() {
    const img = document.getElementById('cropTargetImg');
    if (!img) return;
    const currentRot = parseInt(img.dataset.rotation || '0', 10);
    const nextRot = (currentRot + 90) % 360;
    img.dataset.rotation = nextRot;
    img.style.transform = `rotate(${nextRot}deg)`;
  }

  function setAspectRatio(ratio, btn) {
    document.querySelectorAll('.aspect-ratio-tabs .cat-pill').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    const container = document.getElementById('cropAspectBox');
    if (!container) return;
    if (ratio === '1:1') {
      container.style.width = '200px';
      container.style.height = '200px';
    } else if (ratio === '3:4') {
      container.style.width = '180px';
      container.style.height = '240px';
    } else if (ratio === '4:3') {
      container.style.width = '240px';
      container.style.height = '180px';
    } else {
      container.style.width = '210px';
      container.style.height = '210px';
    }
  }

  function setAvailability(status) {
    const lbl = document.getElementById('selectedAvailLabel');
    if (lbl) lbl.textContent = status;
    const menu = document.getElementById('availDropdownMenu');
    if (menu) menu.classList.add('hidden');
    document.querySelectorAll('.dropdown-popover-menu .dropdown-option').forEach(opt => {
      opt.classList.toggle('active', opt.textContent.includes(status));
    });
    showToast(`Garment availability marked as ${status}`);
  }

  function selectFeedbackOption(labelEl) {
    document.querySelectorAll('.feedback-radio-list .feedback-option').forEach(opt => opt.classList.remove('selected'));
    labelEl.classList.add('selected');
    const radio = labelEl.querySelector('input[type="radio"]');
    if (radio) radio.checked = true;
  }

  function retryUpload() {
    showToast('🔄 Retrying photo upload...');
    setTimeout(() => {
      showToast('✅ All wardrobe items uploaded successfully!');
      setTimeout(() => goToScreen('today'), 800);
    }, 1000);
  }

  function tryReconnect() {
    showToast('📶 Reconnecting to Woobi Cloud...');
    setTimeout(() => {
      showToast('Online! Synchronizing latest suggestions.');
      goToScreen('today');
    }, 900);
  }

  function confirmDeleteAccount() {
    const sm = getSettingsManager();
    if (sm) {
      if (sm.privacy) sm.privacy.clearAllLocalData('CONFIRM_DELETE_ALL');
      if (sm.account) sm.account.deleteAccountData('CONFIRM_DELETE');
    }
    showToast('Account data deleted. Resetting to setup...');
    setTimeout(() => {
      goToScreen('welcome');
    }, 900);
  }

  // Toast Notification Helper
  function showToast(msg, type = 'info', duration = 3200) {
    if (typeof window !== 'undefined' && window.toastService && typeof window.toastService.show === 'function') {
      window.toastService.show(msg, type, duration);
    }
    const toast = document.getElementById('toastPopup');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('visible');
    setTimeout(() => {
      toast.classList.remove('visible');
    }, duration);
  }

  // =========================================================================
  // 07. INTERACTIVE 3D VIRTUAL FASHION STUDIO ENGINE
  // =========================================================================
  const studioState = {
    selectedTop: WARDROBE_ITEMS.find(i => i.id === 'item_1') || WARDROBE_ITEMS[0],
    selectedBottom: WARDROBE_ITEMS.find(i => i.id === 'item_2') || WARDROBE_ITEMS[1],
    selectedShoes: WARDROBE_ITEMS.find(i => i.id === 'item_4') || WARDROBE_ITEMS[3],
    selectedAccessory: WARDROBE_ITEMS.find(i => i.id === 'item_10') || null,
    activeCategory: 'Tops',
    isDrawerOpen: true,
    avatarRotation: 0,
    isGenerating: false,
    currentModelPhoto: 'assets/model_tryon_navy.jpg',
    presetIndex: 0
  };

  const STUDIO_PRESETS = [
    {
      name: 'Navy Everyday Contrast',
      modelPhoto: 'assets/model_tryon_navy.jpg',
      topId: 'item_1',
      bottomId: 'item_2',
      shoeId: 'item_4',
      accId: 'item_10',
      score: 92,
      headline: 'A breathable, crisp contrast look perfectly suited for Chennai heat.',
      pros: ['High-contrast navy and beige palette', 'Breathable lightweight cotton prevents heat retention', 'All items 100% clean and prepped'],
      cons: ['Casual footwear - swap to loafers for boardroom meetings']
    },
    {
      name: 'Crisp Linen Tailored',
      modelPhoto: 'assets/model_tryon_linen.jpg',
      topId: 'item_7',
      bottomId: 'item_2',
      shoeId: 'item_9',
      accId: 'item_10',
      score: 95,
      headline: 'Refined modern tailoring with relaxed natural drape.',
      pros: ['Pure linen weave maximizes natural airflow', 'Earthy tan loafers harmonize beautifully with beige chinos', 'Sharp minimalist watch accentuates clean cuffs'],
      cons: ['Wrinkle-sensitive in humid weather - iron gently']
    },
    {
      name: 'Modern Heritage Kurta',
      modelPhoto: 'assets/model_tryon_kurta.jpg',
      topId: 'item_3',
      bottomId: 'item_13',
      shoeId: 'item_9',
      accId: 'item_10',
      score: 89,
      headline: 'Elevated traditional drape with contemporary styling.',
      pros: ['Subtle olive tone flatters Indian skin tones', 'Comfortable relaxed silhouette for cultural celebrations', 'Supple leather loafers anchor the festive look'],
      cons: ['Palazzo pants require careful hem clearance outdoors']
    },
    {
      name: 'Terracotta Urban Street',
      modelPhoto: 'assets/model_tryon_maroon.jpg',
      topId: 'item_5',
      bottomId: 'item_6',
      shoeId: 'item_4',
      accId: 'item_10',
      score: 84,
      headline: 'Warm rich tones balanced with structured monochrome.',
      pros: ['Deep rich jewel tone adds visual warmth', 'Athletic sneakers ground the silhouette for walking ease', 'Clean wrist accessory adds subtle polish'],
      cons: ['Garment fit is slightly snug around shoulders']
    }
  ];


  // ===================================================================
  // SÉRÉN 3D VIRTUAL FASHION STUDIO CONTROLLER
  // ===================================================================

  const SUPABASE_CDN = 'https://lewsuhfhagpjootunpsa.supabase.co/storage/v1/object/public/Troys%20Assets/assets/';

  const SEREN_GARMENTS = [
    { id: 'cardigan', cat: 'tops', name: 'Cream Knit Cardigan', photo: SUPABASE_CDN + 'style_casual.jpg', is3D: true, sub: 'Cozy drop-shoulder knit' },
    { id: 'blazer', cat: 'tops', name: 'Camel Smart Blazer', photo: SUPABASE_CDN + 'smart_blazer.jpg', is3D: true, sub: 'Structured tailored wool' },
    { id: 'navy_shirt', cat: 'tops', name: 'Navy Oxford Shirt', photo: SUPABASE_CDN + 'navy_shirt.jpg', is3D: true, sub: 'Crisp button-down collar' },
    { id: 'striped_sweater', cat: 'tops', name: 'Breton Striped Sweater', photo: SUPABASE_CDN + 'style_casual.jpg', is3D: true, sub: 'French nautical knit' },
    { id: 'tank', cat: 'tops', name: 'Ribbed Ivory Tank', photo: SUPABASE_CDN + 'welcome_hero.jpg', is3D: true, sub: 'Scoop neck luxury cotton' },

    { id: 'taupe_wide', cat: 'bottoms', name: 'Tailored Taupe Trousers', photo: SUPABASE_CDN + 'beige_chinos.jpg', is3D: true, sub: 'Pleated high-waisted drape' },
    { id: 'dark_denim', cat: 'bottoms', name: 'Dark Indigo Straight Jeans', photo: SUPABASE_CDN + 'dark_denim.jpg', is3D: true, sub: 'Tailored Japanese denim' },
    { id: 'white_chinos', cat: 'bottoms', name: 'Crisp Ivory Chinos', photo: SUPABASE_CDN + 'beige_chinos.jpg', is3D: true, sub: 'Clean minimalist cut' },

    { id: 'blazer', cat: 'outerwear', name: 'Camel Smart Blazer', photo: SUPABASE_CDN + 'smart_blazer.jpg', is3D: true, sub: 'Structured tailored wool' },
    { id: 'cardigan', cat: 'outerwear', name: 'Cream Knit Cardigan', photo: SUPABASE_CDN + 'style_casual.jpg', is3D: true, sub: 'Cozy drop-shoulder knit' },

    { id: 'loafers', cat: 'shoes', name: 'Caramel Leather Loafers', photo: SUPABASE_CDN + 'tan_loafers.jpg', is3D: true, sub: 'Polished brass horsebit' },
    { id: 'sneakers', cat: 'shoes', name: 'Clean White Sneakers', photo: SUPABASE_CDN + 'white_sneakers.jpg', is3D: true, sub: 'Minimalist court leather' }
  ];

  const STYLING_REVIEWS = {
    'cardigan': {
      score: 94,
      summary: 'Elevated quiet luxury with rich textural harmony and soft tonal drape.',
      works: [
        'Cream ribbed knit texture complements fluid high-waisted trousers',
        'Tortoiseshell buttons create subtle grounding vertical interest',
        'Soft drop shoulder softens the silhouette naturally'
      ],
      improve: [
        'Add a slender caramel leather belt for tailored definition',
        'Gold huggie earrings would catch the studio light beautifully'
      ],
      altTop: 'blazer',
      altShoe: 'loafers'
    },
    'blazer': {
      score: 96,
      summary: 'Sharply tailored modernism with flawless proportion and warmth.',
      works: [
        'Structured camel wool shoulder line frames the posture with authority',
        'Crisp peaked lapels elongate the neckline',
        'Striking contrast against neutral trousers'
      ],
      improve: [
        'Push blazer sleeves up to forearm for effortless sprezzatura flair',
        'Pair with minimal leather envelope clutch for formal polish'
      ],
      altTop: 'navy_shirt',
      altShoe: 'loafers'
    },
    'navy_shirt': {
      score: 91,
      summary: 'Crisp coastal elegance with rich Mediterranean tone depth.',
      works: [
        'Deep navy poplin offers high visual contrast',
        'Pointed collar frames the jawline cleanly',
        'Timeless tailored silhouette'
      ],
      improve: [
        'Unbutton the top two buttons for relaxed movement',
        'Roll sleeves to mid-arm for an inspired weekend touch'
      ],
      altTop: 'cardigan',
      altShoe: 'sneakers'
    },
    'striped_sweater': {
      score: 89,
      summary: 'Playful French nautical ease with effortless everyday charm.',
      works: [
        'Breton stripe rhythm introduces dynamic optical dimension',
        'Clean crewneck balances wide-leg trouser volume',
        'Approachable, timeless weekend aesthetic'
      ],
      improve: [
        'Drape loosely over shoulders if layered over a clean tee',
        'Pair with clean white sneakers to anchor the nautical vibe'
      ],
      altTop: 'cardigan',
      altShoe: 'sneakers'
    },
    'tank': {
      score: 84,
      summary: 'Pure minimalist studio silhouette with clean architectural lines.',
      works: [
        'Ribbed knit vertical lines flatter the waistline taper',
        'Contrasting warm taupe trousers ground the soft ivory top',
        'Effortless base layer for summer warmth'
      ],
      improve: [
        'Shoulders are open — consider layering the cream knit cardigan for evening warmth',
        'A minimal pendant necklace would accent the scoop neckline'
      ],
      altTop: 'cardigan',
      altShoe: 'loafers'
    }
  };

  let serenCurrentCat = 'all';

  let virtualStudioReady = null;

  function prepareVirtualStudio() {
    if (virtualStudioReady) return virtualStudioReady;
    virtualStudioReady = new Promise(resolve => {
      const studio = window.Studio3D;
      if (!studio) { resolve(false); return; }
      try {
        if (!studio.isInitialized && typeof studio.init === 'function') {
          studio.init('seren3dContainer', 'seren3dCanvas');
        }
      } catch (error) {
        console.error('Studio startup error:', error);
        window.showStudio3DFallback?.('The 3D studio could not start. You can retry from the dashboard.');
      }
      // Instant reveal: dissolve veil immediately and resize canvas so UI & 3D world appear at once
      if (typeof studio.dismissLoadingVeil === 'function') {
        studio.dismissLoadingVeil();
      }
      if (typeof studio.onResize === 'function') {
        studio.onResize();
      }
      resolve(true);
    });
    return virtualStudioReady;
  }

  function initVirtualStudio() {
    prepareVirtualStudio().then(() => {
      if (window.Studio3D?.isInitialized && !document.querySelector('.app-welcome[open]')) {
        window.Studio3D.onResize();
        if (typeof window.Studio3D.dismissLoadingVeil === 'function') {
          window.Studio3D.dismissLoadingVeil();
        }
      }
    });
    renderSerenGarments('all');
    updateSerenGreeting();
  }

  function renderSerenGarments(cat) {
    const grid = document.getElementById('serenGarmentGrid');
    if (!grid) return;

    serenCurrentCat = cat || 'all';

    let items = SEREN_GARMENTS;
    if (serenCurrentCat !== 'all') {
      items = items.filter(i => i.cat === serenCurrentCat);
    }

    if (state.wardrobe && state.wardrobe.length > 0) {
      const userItems = state.wardrobe.map(item => {
        let cat = 'tops';
        let sub = 'Shirt';
        if (isShoe(item)) {
          cat = 'shoes';
          sub = 'Shoes';
        } else if (isPant(item)) {
          cat = 'bottoms';
          sub = 'Pants';
        } else if (isShirt(item)) {
          cat = 'tops';
          sub = 'Shirt';
        } else if (isAccessory(item)) {
          cat = 'accessories';
          sub = 'Accessory';
        }
        return {
          id: item.id,
          cat,
          name: item.name,
          photo: item.photo,
          is3D: false,
          sub
        };
      });

      if (serenCurrentCat === 'all') {
        items = [...items, ...userItems];
      } else {
        items = [...items, ...userItems.filter(i => i.cat === serenCurrentCat)];
      }
    }

    grid.innerHTML = items.map(item => `
      <div class="seren-garment-item" onclick="app.serenWearGarment('${item.cat}', '${item.id}', ${item.is3D})" title="Wear ${item.name}">
        <div class="garment-thumb-box">
          <img src="${item.photo}" alt="${item.name}" onerror="this.src='assets/navy_shirt.jpg'">
          ${item.is3D ? '<span class="ready-3d-badge">3D READY</span>' : '<span class="ready-2d-badge">2D PHOTO</span>'}
        </div>
        <div class="garment-item-info">
          <strong class="garment-item-name">${item.name}</strong>
          <span class="garment-item-sub">${item.sub}</span>
        </div>
      </div>
    `).join('');
  }

  function serenFilterCat(cat, btn) {
    if (btn) {
      document.querySelectorAll('.seren-cat-tab').forEach(t => t.classList.remove('active'));
      btn.classList.add('active');
    }
    renderSerenGarments(cat);
  }

  function openStudioWardrobe(forceOpen = true) {
    if (state.currentScreen !== 'today') {
      goToScreen('today');
    }
    serenToggleWardrobe(forceOpen);
  }

  function serenToggleWardrobe(forceOpen) {
    const sheet = document.getElementById('serenWardrobeSheet');
    if (!sheet) return;

    const isOpening = forceOpen !== undefined ? forceOpen : sheet.classList.contains('hidden');

    if (isOpening) {
      sheet.classList.remove('hidden');
      renderWardrobeGrid();
      updateWardrobeCounts();
      setStudioCamera('STUDIO_OVERVIEW');
    } else {
      sheet.classList.add('hidden');
      setStudioCamera('STUDIO_OVERVIEW');
    }
  }

  function serenToggleDailyLooks(forceOpen) {
    const drawer = document.getElementById('dailyLooksDrawer');
    if (!drawer) return;

    if (forceOpen === undefined) {
      drawer.classList.toggle('hidden');
    } else if (forceOpen) {
      drawer.classList.remove('hidden');
      renderCurrentLook();
    } else {
      drawer.classList.add('hidden');
    }
  }

  function serenWearGarment(cat, garmentId, is3D) {
    if (is3D && window.Studio3D) {
      let engineCat = 'top';
      if (cat === 'bottoms' || cat === 'bottom') engineCat = 'bottom';
      else if (cat === 'shoes' || cat === 'shoe') engineCat = 'shoes';
      else engineCat = 'top';

      const mappedId = garmentId === 'wide_linen' ? 'taupe_wide' : garmentId;
      window.Studio3D.equipGarment(engineCat, mappedId);
      window.Studio3D.setCameraState('STUDIO_OVERVIEW');

      const itemRecord = SEREN_GARMENTS.find(g => g.id === garmentId);
      const displayName = itemRecord ? itemRecord.name : garmentId.replace('_', ' ');
      showToast(`Equipped: ${displayName} ♡`);

      const thumb = document.getElementById('serenReviewThumb');
      if (thumb) {
        if (garmentId === 'cardigan') thumb.src = 'assets/style_casual.jpg';
        else if (garmentId === 'blazer') thumb.src = 'assets/smart_blazer.jpg';
        else if (garmentId === 'navy_shirt') thumb.src = 'assets/navy_shirt.jpg';
        else if (garmentId === 'striped_sweater') thumb.src = 'assets/style_casual.jpg';
        else if (garmentId === 'tank') thumb.src = 'assets/welcome_hero.jpg';
      }
    } else {
      showToast(`2D item selected. Previewing in wardrobe catalog.`);
    }

    setTimeout(() => {
      serenToggleWardrobe(false);
    }, 450);
  }

  // =========================================================================
  // TODAY'S OUTFIT RECOMMENDATION (AI STYLIST) & 3D STUDIO TRY-ON
  // =========================================================================
  let _activeDailyRecommendation = null;
  let _selectedRecommendationDate = null;
  let _recommendationEngineInstance = null;

  function getRecommendationEngine() {
    if (_recommendationEngineInstance) return _recommendationEngineInstance;
    if (typeof window !== 'undefined' && window.WoobiRecommendations && typeof window.WoobiRecommendations.createRecommendationEngine === 'function') {
      _recommendationEngineInstance = window.WoobiRecommendations.createRecommendationEngine();
      return _recommendationEngineInstance;
    }
    if (typeof window !== 'undefined' && window.WoobiStudioFeatures && typeof window.WoobiStudioFeatures.createRecommendationEngine === 'function') {
      _recommendationEngineInstance = window.WoobiStudioFeatures.createRecommendationEngine();
      return _recommendationEngineInstance;
    }
    if (typeof window !== 'undefined' && window.engineHarmonyInstance) {
      _recommendationEngineInstance = window.engineHarmonyInstance;
      return _recommendationEngineInstance;
    }
    if (typeof window !== 'undefined' && window.EngineHarmony) {
      _recommendationEngineInstance = new window.EngineHarmony();
      return _recommendationEngineInstance;
    }
    return null;
  }

  function getStoredRecommendationHistory() {
    try {
      const raw = localStorage.getItem('woobi_recommendation_history');
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return [];
  }

  function saveStoredRecommendationHistory(rec) {
    if (!rec || !rec.id) return;
    try {
      const history = getStoredRecommendationHistory();
      history.push({
        id: rec.id,
        date: rec.date,
        top: rec.top?.id || rec.top,
        bottom: rec.bottom?.id || rec.bottom,
        timestamp: Date.now()
      });
      if (history.length > 30) history.shift();
      localStorage.setItem('woobi_recommendation_history', JSON.stringify(history));
    } catch (e) {}
  }

  function openDailyRecommendation(dateStr) {
    const todayStr = new Date().toISOString().slice(0, 10);
    _selectedRecommendationDate = dateStr || _selectedRecommendationDate || todayStr;

    // 1. Gather active wardrobe items (merging user's custom clothes with catalog basics)
    const userWardrobe = Array.isArray(state.wardrobe) ? state.wardrobe : [];
    const wardrobePool = userWardrobe.length > 0
      ? [...userWardrobe, ...WARDROBE_ITEMS.filter(item => !userWardrobe.some(u => u.id === item.id))]
      : WARDROBE_ITEMS;

    // 2. Generate recommendation
    const engine = getRecommendationEngine();
    const history = getStoredRecommendationHistory();

    if (engine && typeof engine.generateDailyRecommendation === 'function') {
      _activeDailyRecommendation = engine.generateDailyRecommendation(wardrobePool, {
        dateStr: _selectedRecommendationDate,
        history
      });
    } else {
      _activeDailyRecommendation = generateFallbackDailyRecommendation(wardrobePool, _selectedRecommendationDate, history);
    }

    // Enrich with Engine Harmony if not already attached
    if (_activeDailyRecommendation && _activeDailyRecommendation.isAvailable && !_activeDailyRecommendation.subScores) {
      if (typeof window !== 'undefined' && window.engineHarmonyInstance && typeof window.engineHarmonyInstance.scoreOutfit === 'function') {
        try {
          const ensemble = {
            top: _activeDailyRecommendation.top,
            bottom: _activeDailyRecommendation.bottom,
            shoes: _activeDailyRecommendation.shoes,
            accessories: _activeDailyRecommendation.accessory ? [_activeDailyRecommendation.accessory] : []
          };
          const report = window.engineHarmonyInstance.scoreOutfit(ensemble, { occasion: 'smart_casual' });
          if (report && typeof report.score === 'number') {
            _activeDailyRecommendation.subScores = report.subScores;
            _activeDailyRecommendation.dominantHarmony = report.dominantHarmony;
            _activeDailyRecommendation.tier = report.tier;
            _activeDailyRecommendation.badge = report.badge;
            if (Array.isArray(report.strengths) && report.strengths.length > 0) {
              _activeDailyRecommendation.strengths = report.strengths;
            }
          }
        } catch (e) {}
      }
    }

    // 3. Update date headline
    const dateEl = document.getElementById('recTodayDate');
    if (dateEl && _activeDailyRecommendation) {
      dateEl.textContent = _activeDailyRecommendation.formattedDate || _selectedRecommendationDate;
    }

    // 4. Render day switcher chips
    renderRecommendationDayChips(_selectedRecommendationDate);

    // 5. Render recommendation card
    renderDailyRecommendationCard(_activeDailyRecommendation);

    // 6. Transition to dedicated recommendation screen
    goToScreen('today-recommendation');
  }

  function exitDailyRecommendation() {
    goToScreen('today');
  }

  function selectRecommendationDate(dateStr) {
    openDailyRecommendation(dateStr);
  }

  function renderRecommendationDayChips(activeDateStr) {
    const container = document.getElementById('recDayChips');
    if (!container) return;

    const baseDate = new Date();
    const chips = [];
    const offsets = [-2, -1, 0, 1, 2, 3, 4];

    offsets.forEach(offset => {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + offset);
      const iso = d.toISOString().slice(0, 10);
      const isSelected = iso === activeDateStr;

      let label = '';
      if (offset === 0) label = 'Today';
      else if (offset === -1) label = 'Yesterday';
      else if (offset === 1) label = 'Tomorrow';
      else {
        const dayShort = d.toLocaleDateString('en-US', { weekday: 'short' });
        const dateShort = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        label = `${dayShort}, ${dateShort}`;
      }

      chips.push(`
        <button type="button" class="rec-day-chip ${isSelected ? 'active' : ''}"
          onclick="app.selectRecommendationDate('${iso}')"
          role="tab" aria-selected="${isSelected}">
          <span class="rec-chip-dot"></span>
          <span class="rec-chip-label">${label}</span>
        </button>
      `);
    });

    container.innerHTML = chips.join('');
  }

  function renderDailyRecommendationCard(rec) {
    const container = document.getElementById('recCardContainer');
    if (!container) return;

    if (!rec || !rec.isAvailable) {
      container.innerHTML = `
        <div class="rec-empty-card">
          <div class="rec-empty-icon">✨</div>
          <h3 class="rec-empty-title">More Wardrobe Items Needed</h3>
          <p class="rec-empty-text">
            ${rec?.message || 'Add at least one top and one bottom to your digital wardrobe so your AI stylist can generate your daily outfit.'}
          </p>
          <button type="button" class="btn-primary" onclick="app.openCameraModal()">
            + Add Clothes to Wardrobe
          </button>
        </div>
      `;
      return;
    }

    const top = rec.top;
    const bottom = rec.bottom;
    const shoes = rec.shoes;
    const accessory = rec.accessory;

    const topPhoto = top.photo || 'assets/navy_shirt.jpg';
    const bottomPhoto = bottom.photo || 'assets/beige_chinos.jpg';
    const shoePhoto = shoes ? (shoes.photo || 'assets/white_sneakers.jpg') : 'assets/white_sneakers.jpg';
    const accPhoto = accessory ? (accessory.photo || 'assets/leather_watch.jpg') : 'assets/leather_watch.jpg';

    // Harmony breakdown metrics from Engine Harmony
    const subScores = rec.subScores || {
      color: Math.min(99, (rec.harmonyScore || 92) + 2),
      formality: rec.harmonyScore || 90,
      silhouette: 92,
      occasionSeason: 94
    };

    const colorScore = Math.round(subScores.color || 95);
    const formalityScore = Math.round(subScores.formality || 92);
    const silhouetteScore = Math.round(subScores.silhouette || 90);
    const seasonScore = Math.round(subScores.occasionSeason || subScores.patternTexture || 91);

    // Dominant harmony scheme label
    const formatHarmonyScheme = (scheme) => {
      const s = (scheme || '').toLowerCase().replace(/_/g, ' ');
      if (s.includes('neutral')) return '🎨 Neutral Accent Harmony';
      if (s.includes('complementary')) return '🎨 Complementary Balance';
      if (s.includes('analogous')) return '🎨 Harmonious Analogous Flow';
      if (s.includes('monochromatic')) return '🎨 Monochromatic Elegance';
      if (s.includes('triadic')) return '🎨 Balanced Triadic Vibrancy';
      return '🎨 Aesthetic Tonal Harmony';
    };

    const harmonySchemeLabel = formatHarmonyScheme(rec.dominantHarmony);
    const tierBadge = rec.badge || (rec.harmonyScore >= 90 ? '✨ Elite Look' : '★ Harmonious Look');

    // Strengths list
    const strengths = Array.isArray(rec.strengths) && rec.strengths.length > 0
      ? rec.strengths
      : [
          'Balanced contrast between topwear and bottomwear tones',
          'Proportionally balanced silhouette tailored for daily comfort'
        ];

    const strengthsHtml = strengths.map(st => `
      <div class="rec-strength-item">
        <span class="rec-strength-icon">✓</span>
        <span>${st}</span>
      </div>
    `).join('');

    container.innerHTML = `
      <div class="rec-fashion-card">
        <!-- Top Banner: Theme & Harmony Score -->
        <div class="rec-card-top-bar">
          <div class="rec-theme-pill">
            <span class="rec-theme-text">${rec.title || "Today's Curated Look"}</span>
          </div>
          <div class="rec-tier-pill">
            <span class="rec-tier-text">${tierBadge}</span>
          </div>
          <div class="rec-score-pill">
            <span class="rec-score-value">${rec.harmonyScore || 96}%</span>
            <span class="rec-score-sub">Synergy</span>
          </div>
        </div>

        <!-- Engine Harmony Scheme Banner -->
        <div class="rec-harmony-banner">
          <span class="rec-harmony-scheme">${harmonySchemeLabel}</span>
          <span class="rec-contrast-badge">Tonal Contrast: Balanced</span>
        </div>

        <!-- Outfit Collage Preview Grid -->
        <div class="rec-preview-grid">
          <div class="rec-preview-slot rec-slot-top" title="${top.name}">
            <img src="${topPhoto}" alt="${top.name}" onerror="this.src='assets/navy_shirt.jpg'" />
            <div class="rec-slot-badge">TOPWEAR</div>
            <div class="rec-slot-name">${top.name}</div>
          </div>
          <div class="rec-preview-slot rec-slot-bottom" title="${bottom.name}">
            <img src="${bottomPhoto}" alt="${bottom.name}" onerror="this.src='assets/beige_chinos.jpg'" />
            <div class="rec-slot-badge">BOTTOMWEAR</div>
            <div class="rec-slot-name">${bottom.name}</div>
          </div>
          ${shoes ? `
          <div class="rec-preview-slot rec-slot-shoes" title="${shoes.name}">
            <img src="${shoePhoto}" alt="${shoes.name}" onerror="this.src='assets/white_sneakers.jpg'" />
            <div class="rec-slot-badge">FOOTWEAR</div>
            <div class="rec-slot-name">${shoes.name}</div>
          </div>` : ''}
          ${accessory ? `
          <div class="rec-preview-slot rec-slot-acc" title="${accessory.name}">
            <img src="${accPhoto}" alt="${accessory.name}" onerror="this.src='assets/leather_watch.jpg'" />
            <div class="rec-slot-badge">ACCESSORY</div>
            <div class="rec-slot-name">${accessory.name}</div>
          </div>` : ''}
        </div>

        <!-- Engine Harmony Stylist Rationale & Multi-Factor Breakdown -->
        <div class="rec-rationale-box">
          <div class="rec-rationale-title-row">
            <span class="rec-rationale-icon">✨</span>
            <span class="rec-rationale-title">Engine Harmony Stylist Analysis</span>
          </div>
          <p class="rec-rationale-text">${rec.explanation}</p>

          <div class="rec-harmony-strengths">
            ${strengthsHtml}
          </div>

          <div class="rec-subscores-grid">
            <div class="rec-subscore-item">
              <div class="rec-subscore-label-row">
                <span class="rec-subscore-label">Color Science</span>
                <span class="rec-subscore-val">${colorScore}%</span>
              </div>
              <div class="rec-subscore-bar"><div class="rec-subscore-fill color" style="width: ${colorScore}%"></div></div>
            </div>
            <div class="rec-subscore-item">
              <div class="rec-subscore-label-row">
                <span class="rec-subscore-label">Formality & Style</span>
                <span class="rec-subscore-val">${formalityScore}%</span>
              </div>
              <div class="rec-subscore-bar"><div class="rec-subscore-fill formality" style="width: ${formalityScore}%"></div></div>
            </div>
            <div class="rec-subscore-item">
              <div class="rec-subscore-label-row">
                <span class="rec-subscore-label">Silhouette & Fit</span>
                <span class="rec-subscore-val">${silhouetteScore}%</span>
              </div>
              <div class="rec-subscore-bar"><div class="rec-subscore-fill silhouette" style="width: ${silhouetteScore}%"></div></div>
            </div>
            <div class="rec-subscore-item">
              <div class="rec-subscore-label-row">
                <span class="rec-subscore-label">Season & Fabric</span>
                <span class="rec-subscore-val">${seasonScore}%</span>
              </div>
              <div class="rec-subscore-bar"><div class="rec-subscore-fill season" style="width: ${seasonScore}%"></div></div>
            </div>
          </div>
        </div>

        <!-- Wardrobe Item Breakdown Rows with Change Option -->
        <div class="rec-garments-list">
          <div class="rec-list-header">
            <span>CLOTHING BREAKDOWN</span>
            <span class="rec-list-count">${(shoes ? 3 : 2) + (accessory ? 1 : 0)} Pieces</span>
          </div>

          <div class="rec-garment-row">
            <div class="rec-row-thumb">
              <img src="${topPhoto}" alt="${top.name}" onerror="this.src='assets/navy_shirt.jpg'" />
            </div>
            <div class="rec-row-details">
              <div class="rec-row-headline">
                <span class="rec-row-name">${top.name}</span>
                <button type="button" class="rec-change-btn" onclick="app.openChangeGarmentModal('top')" aria-label="Change Topwear">Change</button>
              </div>
              <span class="rec-row-category">${top.subCategory || top.category || 'Tops'} · Fit: ${top.fit || 'perfect'}</span>
            </div>
          </div>

          <div class="rec-garment-row">
            <div class="rec-row-thumb">
              <img src="${bottomPhoto}" alt="${bottom.name}" onerror="this.src='assets/beige_chinos.jpg'" />
            </div>
            <div class="rec-row-details">
              <div class="rec-row-headline">
                <span class="rec-row-name">${bottom.name}</span>
                <button type="button" class="rec-change-btn" onclick="app.openChangeGarmentModal('bottom')" aria-label="Change Bottomwear">Change</button>
              </div>
              <span class="rec-row-category">${bottom.subCategory || bottom.category || 'Bottoms'} · Fit: ${bottom.fit || 'perfect'}</span>
            </div>
          </div>

          ${shoes ? `
          <div class="rec-garment-row">
            <div class="rec-row-thumb">
              <img src="${shoePhoto}" alt="${shoes.name}" onerror="this.src='assets/white_sneakers.jpg'" />
            </div>
            <div class="rec-row-details">
              <div class="rec-row-headline">
                <span class="rec-row-name">${shoes.name}</span>
                <button type="button" class="rec-change-btn" onclick="app.openChangeGarmentModal('shoes')" aria-label="Change Footwear">Change</button>
              </div>
              <span class="rec-row-category">${shoes.subCategory || shoes.category || 'Footwear'} · Coordinated</span>
            </div>
          </div>` : ''}

          ${accessory ? `
          <div class="rec-garment-row">
            <div class="rec-row-thumb">
              <img src="${accPhoto}" alt="${accessory.name}" onerror="this.src='assets/leather_watch.jpg'" />
            </div>
            <div class="rec-row-details">
              <div class="rec-row-headline">
                <span class="rec-row-name">${accessory.name}</span>
                <button type="button" class="rec-change-btn" onclick="app.openChangeGarmentModal('accessory')" aria-label="Change Accessory">Change</button>
              </div>
              <span class="rec-row-category">${accessory.subCategory || accessory.category || 'Accessories'} · Accent</span>
            </div>
          </div>` : ''}
        </div>

        <!-- Action Section: Try On, Like, Save, Custom Builder -->
        <button type="button" class="rec-tryon-action-btn" id="recTryOnBtn" onclick="app.tryOnRecommendedOutfit()" aria-label="Try On Outfit in 3D Studio">
          <span class="rec-tryon-btn-glow"></span>
          <span class="rec-tryon-btn-icon">✨</span>
          <span class="rec-tryon-btn-label">TRY ON IN 3D STUDIO</span>
          <span class="rec-tryon-btn-arrow">→</span>
        </button>

        <div class="rec-action-row">
          <button type="button" class="rec-action-btn-secondary" id="recLikeBtn_today" onclick="app.likeRecommendedOutfit('today')">
            <span>❤️</span> Like Look
          </button>
          <button type="button" class="rec-action-btn-secondary" onclick="app.saveRecommendedOutfit('today')">
            <span>🔖</span> Save Lookbook
          </button>
          <button type="button" class="rec-action-btn-secondary" onclick="app.openCustomBuilderWithOutfit('${top.id}', '${bottom.id}', '${shoes ? shoes.id : ''}')">
            <span>🛠️</span> Customize
          </button>
        </div>
      </div>

      <!-- RECOMMENDATION V2 DISCOVERY FEED -->
      <div class="rec-discovery-v2-container">
        ${renderRecommendationDiscoverySectionsHtml()}
      </div>
    `;
  }

  function renderRecommendationDiscoverySectionsHtml() {
    const userWardrobe = Array.isArray(state.wardrobe) ? state.wardrobe : [];
    const pool = [...userWardrobe, ...WARDROBE_ITEMS.filter(item => !userWardrobe.some(u => u.id === item.id))];

    // Pick a featured top for "Complete the Outfit"
    const featuredTop = pool.find(i => isShirt(i)) || { id: 'navy_shirt', name: 'Navy shirt', photo: 'assets/navy_shirt.jpg' };
    const bottoms = pool.filter(i => isPant(i));
    const altBottom1 = bottoms[0] || { id: 'taupe_wide', name: 'Taupe wide chinos', photo: 'assets/beige_chinos.jpg' };
    const altBottom2 = bottoms[1] || { id: 'dark_denim', name: 'Dark denim jeans', photo: 'assets/beige_chinos.jpg' };

    return `
      <!-- Section 1: Based on Your Style -->
      <div class="rec-v2-section">
        <div class="rec-v2-section-header">
          <div>
            <h3 class="rec-v2-title">🎯 Based on Your Style</h3>
            <p class="rec-v2-subtitle">Tailored to your aesthetic & fit profile</p>
          </div>
          <span class="rec-v2-badge">Style Match</span>
        </div>
        <div class="rec-v2-cards-scroll">
          <div class="rec-v2-card">
            <div class="rec-v2-card-preview">
              <img class="split-slot" src="assets/navy_shirt.jpg" alt="Navy Shirt" onerror="this.src='assets/navy_shirt.jpg'" />
              <img class="split-slot" src="assets/beige_chinos.jpg" alt="Beige Chinos" onerror="this.src='assets/navy_shirt.jpg'" />
              <span class="rec-v2-card-score">98% Fit</span>
            </div>
            <div class="rec-v2-card-body">
              <h4 class="rec-v2-card-title">Smart Casual Minimal</h4>
              <p class="rec-v2-card-desc">Tonal navy oxford shirt paired with tailored cream chinos for refined daily poise.</p>
              <div class="rec-v2-card-tags">
                <span class="rec-v2-tag">#SmartCasual</span>
                <span class="rec-v2-tag">#OfficeReady</span>
              </div>
              <div class="rec-v2-card-actions">
                <button type="button" class="rec-v2-card-btn primary" onclick="app.tryOnSpecificOutfit('navy_shirt', 'taupe_wide', 'sneakers')">
                  ✨ Try On
                </button>
                <button type="button" class="rec-v2-card-btn secondary" onclick="app.likeRecommendedOutfit('style_1')">
                  ❤️ Like
                </button>
              </div>
            </div>
          </div>

          <div class="rec-v2-card">
            <div class="rec-v2-card-preview">
              <img class="split-slot" src="assets/model_tryon_navy.jpg" alt="Oxford Shirt" onerror="this.src='assets/navy_shirt.jpg'" />
              <img class="split-slot" src="assets/beige_chinos.jpg" alt="Chinos" onerror="this.src='assets/navy_shirt.jpg'" />
              <span class="rec-v2-card-score">95% Fit</span>
            </div>
            <div class="rec-v2-card-body">
              <h4 class="rec-v2-card-title">Clean Striped Tailoring</h4>
              <p class="rec-v2-card-desc">Subtle micro-stripe pattern with pleated relaxed trousers for modern structure.</p>
              <div class="rec-v2-card-tags">
                <span class="rec-v2-tag">#CleanAesthetic</span>
                <span class="rec-v2-tag">#Tailored</span>
              </div>
              <div class="rec-v2-card-actions">
                <button type="button" class="rec-v2-card-btn primary" onclick="app.tryOnSpecificOutfit('${featuredTop.id}', 'taupe_wide', 'sneakers')">
                  ✨ Try On
                </button>
                <button type="button" class="rec-v2-card-btn secondary" onclick="app.likeRecommendedOutfit('style_2')">
                  ❤️ Like
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Section 2: Complete the Outfit -->
      <div class="rec-v2-section">
        <div class="rec-v2-section-header">
          <div>
            <h3 class="rec-v2-title">🧩 Complete the Outfit</h3>
            <p class="rec-v2-subtitle">Built around your "${featuredTop.name}"</p>
          </div>
          <span class="rec-v2-badge">Wardrobe Synergy</span>
        </div>
        <div class="rec-v2-cards-scroll">
          <div class="rec-v2-card">
            <div class="rec-v2-card-preview">
              <img class="split-slot" src="${featuredTop.photo || 'assets/navy_shirt.jpg'}" alt="${featuredTop.name}" onerror="this.src='assets/navy_shirt.jpg'" />
              <img class="split-slot" src="${altBottom1.photo || 'assets/beige_chinos.jpg'}" alt="${altBottom1.name}" onerror="this.src='assets/navy_shirt.jpg'" />
              <span class="rec-v2-card-score">96% Synergy</span>
            </div>
            <div class="rec-v2-card-body">
              <h4 class="rec-v2-card-title">Relaxed Day Out</h4>
              <p class="rec-v2-card-desc">Complements ${featuredTop.name} with ${altBottom1.name} and white leather sneakers.</p>
              <div class="rec-v2-card-actions">
                <button type="button" class="rec-v2-card-btn primary" onclick="app.tryOnSpecificOutfit('${featuredTop.id}', '${altBottom1.id}', 'sneakers')">
                  ✨ Try On
                </button>
              </div>
            </div>
          </div>

          <div class="rec-v2-card">
            <div class="rec-v2-card-preview">
              <img class="split-slot" src="${featuredTop.photo || 'assets/navy_shirt.jpg'}" alt="${featuredTop.name}" onerror="this.src='assets/navy_shirt.jpg'" />
              <img class="split-slot" src="${altBottom2.photo || 'assets/beige_chinos.jpg'}" alt="${altBottom2.name}" onerror="this.src='assets/navy_shirt.jpg'" />
              <span class="rec-v2-card-score">93% Synergy</span>
            </div>
            <div class="rec-v2-card-body">
              <h4 class="rec-v2-card-title">Evening Casual</h4>
              <p class="rec-v2-card-desc">Elevates ${featuredTop.name} with ${altBottom2.name} for an effortless night vibe.</p>
              <div class="rec-v2-card-actions">
                <button type="button" class="rec-v2-card-btn primary" onclick="app.tryOnSpecificOutfit('${featuredTop.id}', '${altBottom2.id}', 'sneakers')">
                  ✨ Try On
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Section 3: Trending Styles & Editorial Inspiration -->
      <div class="rec-v2-section">
        <div class="rec-v2-section-header">
          <div>
            <h3 class="rec-v2-title">🔥 Trending Styles</h3>
            <p class="rec-v2-subtitle">Curated editorial aesthetics for today</p>
          </div>
          <span class="rec-v2-badge">Trending</span>
        </div>
        <div class="rec-v2-cards-scroll">
          <div class="rec-v2-card">
            <div class="rec-v2-card-preview">
              <img class="split-slot" src="assets/navy_shirt.jpg" alt="Linen Top" onerror="this.src='assets/navy_shirt.jpg'" />
              <img class="split-slot" src="assets/beige_chinos.jpg" alt="Pleated Trousers" onerror="this.src='assets/navy_shirt.jpg'" />
              <span class="rec-v2-card-score">Hot 🔥</span>
            </div>
            <div class="rec-v2-card-body">
              <h4 class="rec-v2-card-title">Quiet Luxury Monochrome</h4>
              <p class="rec-v2-card-desc">Understated premium tailoring with organic textured drape and neutral accents.</p>
              <div class="rec-v2-card-actions">
                <button type="button" class="rec-v2-card-btn primary" onclick="app.tryOnSpecificOutfit('navy_shirt', 'taupe_wide', 'sneakers')">
                  ✨ Try On
                </button>
              </div>
            </div>
          </div>

          <div class="rec-v2-card">
            <div class="rec-v2-card-preview">
              <img class="split-slot" src="assets/model_tryon_navy.jpg" alt="Relaxed Fit" onerror="this.src='assets/navy_shirt.jpg'" />
              <img class="split-slot" src="assets/beige_chinos.jpg" alt="Chinos" onerror="this.src='assets/navy_shirt.jpg'" />
              <span class="rec-v2-card-score">Trending</span>
            </div>
            <div class="rec-v2-card-body">
              <h4 class="rec-v2-card-title">Modern City Tailoring</h4>
              <p class="rec-v2-card-desc">Boxy silhouette balance with clean line shoes for an effortless Tokyo silhouette.</p>
              <div class="rec-v2-card-actions">
                <button type="button" class="rec-v2-card-btn primary" onclick="app.tryOnSpecificOutfit('navy_shirt', 'taupe_wide', 'sneakers')">
                  ✨ Try On
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Section 4: Colour Science Combinations -->
      <div class="rec-v2-section">
        <div class="rec-v2-section-header">
          <div>
            <h3 class="rec-v2-title">🎨 Colour Combinations</h3>
            <p class="rec-v2-subtitle">Engine Harmony tonal & complementary science</p>
          </div>
          <span class="rec-v2-badge">Color Science</span>
        </div>
        <div class="rec-v2-color-grid">
          <div class="rec-v2-color-card">
            <div class="rec-v2-swatch-row">
              <div class="rec-v2-swatch" style="background: #1B2936;"></div>
              <div class="rec-v2-swatch" style="background: #F2EFEB;"></div>
            </div>
            <div class="rec-v2-color-info">
              <span class="rec-v2-color-name">Navy & Cream</span>
              <span class="rec-v2-color-reason">High tonal contrast ratio (4.2:1) providing sharp, effortless executive elegance.</span>
            </div>
          </div>

          <div class="rec-v2-color-card">
            <div class="rec-v2-swatch-row">
              <div class="rec-v2-swatch" style="background: #4E5748;"></div>
              <div class="rec-v2-swatch" style="background: #D8CCBE;"></div>
            </div>
            <div class="rec-v2-color-info">
              <span class="rec-v2-color-name">Olive & Sand</span>
              <span class="rec-v2-color-reason">Earthy analogous harmony evoking organic utility and calm sophistication.</span>
            </div>
          </div>

          <div class="rec-v2-color-card">
            <div class="rec-v2-swatch-row">
              <div class="rec-v2-swatch" style="background: #252528;"></div>
              <div class="rec-v2-swatch" style="background: #E5E5E5;"></div>
            </div>
            <div class="rec-v2-color-info">
              <span class="rec-v2-color-name">Charcoal & Ecru</span>
              <span class="rec-v2-color-reason">Modern monochromatic depth that enhances tailored silhouettes without harshness.</span>
            </div>
          </div>

          <div class="rec-v2-color-card">
            <div class="rec-v2-swatch-row">
              <div class="rec-v2-swatch" style="background: #8F4C38;"></div>
              <div class="rec-v2-swatch" style="background: #2B3A4A;"></div>
            </div>
            <div class="rec-v2-color-info">
              <span class="rec-v2-color-name">Terracotta & Indigo</span>
              <span class="rec-v2-color-reason">Split-complementary temperature contrast with vibrant warmth and grounded stability.</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // =========================================================================
  // GARMENT CHANGE / SWAP MODAL (USER'S DIGITAL WARDROBE)
  // =========================================================================
  let _activeChangeSlot = 'top';

  function openChangeGarmentModal(slot) {
    _activeChangeSlot = slot || 'top';
    const modal = document.getElementById('recChangeGarmentModal');
    const titleEl = document.getElementById('recChangeModalTitle');
    const subEl = document.getElementById('recChangeModalSub');
    const gridEl = document.getElementById('recChangeGrid');
    if (!modal || !gridEl) return;

    let slotTitle = 'Topwear';
    if (slot === 'bottom') slotTitle = 'Trousers & Bottoms';
    else if (slot === 'shoes') slotTitle = 'Footwear';
    else if (slot === 'accessory') slotTitle = 'Accessories';

    if (titleEl) titleEl.textContent = `Change ${slotTitle}`;
    if (subEl) subEl.textContent = `Select from your uploaded wardrobe`;

    // Filter user's wardrobe items for this slot (user uploads + catalog items)
    const userWardrobe = Array.isArray(state.wardrobe) ? state.wardrobe : [];
    const pool = userWardrobe.length > 0
      ? [...userWardrobe, ...WARDROBE_ITEMS.filter(item => !userWardrobe.some(u => u.id === item.id))]
      : WARDROBE_ITEMS;

    let filtered = [];
    if (slot === 'top') {
      filtered = pool.filter(i => (i.category || '').toLowerCase() === 'tops' || isShirt(i));
    } else if (slot === 'bottom') {
      filtered = pool.filter(i => (i.category || '').toLowerCase() === 'bottoms' || isPant(i));
    } else if (slot === 'shoes') {
      filtered = pool.filter(i => (i.category || '').toLowerCase() === 'shoes' || isShoe(i));
    } else if (slot === 'accessory') {
      filtered = pool.filter(i => (i.category || '').toLowerCase() === 'accessories' || isAccessory(i));
    }

    // Determine currently selected item ID
    const currentItemId = _activeDailyRecommendation
      ? (_activeDailyRecommendation[slot]?.id || null)
      : null;

    if (filtered.length === 0) {
      gridEl.innerHTML = `
        <div class="rec-change-empty">
          <p class="rec-change-empty-text">No other items found in your wardrobe for this category.</p>
          <button type="button" class="btn-primary" onclick="app.closeChangeGarmentModal(); app.openCameraModal();">
            + Upload New Clothes
          </button>
        </div>
      `;
    } else {
      gridEl.innerHTML = filtered.map(item => {
        const isCurrent = item.id === currentItemId;
        const photo = item.photo || 'assets/navy_shirt.jpg';

        // Real-time prospective synergy calculation with Engine Harmony
        let prospectiveScore = 92;
        if (_activeDailyRecommendation && window.engineHarmonyInstance && typeof window.engineHarmonyInstance.scoreOutfit === 'function') {
          try {
            const testOutfit = {
              top: slot === 'top' ? item : _activeDailyRecommendation.top,
              bottom: slot === 'bottom' ? item : _activeDailyRecommendation.bottom,
              shoes: slot === 'shoes' ? item : _activeDailyRecommendation.shoes,
              accessories: _activeDailyRecommendation.accessory ? [_activeDailyRecommendation.accessory] : []
            };
            const scored = window.engineHarmonyInstance.scoreOutfit(testOutfit, { occasion: 'smart_casual' });
            if (scored && typeof scored.score === 'number') {
              prospectiveScore = scored.score;
            }
          } catch (e) {}
        }

        return `
          <div class="rec-change-card ${isCurrent ? 'selected' : ''}" onclick="app.selectReplacementGarment('${item.id}')" role="button" tabindex="0">
            <div class="rec-change-img-wrap">
              <img src="${photo}" alt="${item.name}" onerror="this.src='assets/navy_shirt.jpg'" />
              ${isCurrent ? '<span class="rec-change-active-tag">Current</span>' : ''}
              <span class="rec-change-synergy-tag">✨ ${prospectiveScore}% Synergy</span>
            </div>
            <div class="rec-change-card-info">
              <span class="rec-change-card-name">${item.name}</span>
              <span class="rec-change-card-sub">${item.subCategory || item.category || ''}</span>
            </div>
          </div>
        `;
      }).join('');
    }

    modal.classList.remove('hidden');
  }

  function closeChangeGarmentModal() {
    const modal = document.getElementById('recChangeGarmentModal');
    if (modal) modal.classList.add('hidden');
  }

  function selectReplacementGarment(itemId) {
    if (!_activeDailyRecommendation) return;

    const userWardrobe = Array.isArray(state.wardrobe) ? state.wardrobe : [];
    const pool = userWardrobe.length > 0
      ? [...userWardrobe, ...WARDROBE_ITEMS.filter(item => !userWardrobe.some(u => u.id === item.id))]
      : WARDROBE_ITEMS;

    const chosen = pool.find(i => i.id === itemId);
    if (!chosen) return;

    const slot = _activeChangeSlot || 'top';
    _activeDailyRecommendation[slot] = chosen;

    // Helper mappings for 3D Studio
    const mapToMannequinTop = (item) => {
      const name = ((item.name || '') + ' ' + (item.subCategory || '')).toLowerCase();
      if (item.modelId) return item.modelId;
      if (['blazer', 'suit'].some(k => name.includes(k))) return 'blazer';
      if (['cardigan', 'knit'].some(k => name.includes(k))) return 'cardigan';
      if (['striped', 'sweater', 'breton'].some(k => name.includes(k))) return 'striped_sweater';
      if (['tank', 'crop'].some(k => name.includes(k))) return 'tank';
      if (['navy', 'shirt', 'oxford', 'poplin', 'linen', 'kurta', 'kurti', 'top', 'tee'].some(k => name.includes(k))) return 'navy_shirt';
      return 'navy_shirt';
    };

    const mapToMannequinBottom = (item) => {
      const name = ((item.name || '') + ' ' + (item.subCategory || '')).toLowerCase();
      if (item.modelId) return item.modelId;
      if (['denim', 'jeans', 'skirt', 'dark'].some(k => name.includes(k))) return 'denim';
      if (['linen', 'palazzo'].some(k => name.includes(k))) return 'wide_linen';
      if (['taupe', 'chinos', 'trouser', 'pant', 'beige'].some(k => name.includes(k))) return 'taupe_wide';
      return 'taupe_wide';
    };

    const mapToMannequinShoes = (item) => {
      if (!item) return 'sneakers';
      const name = ((item.name || '') + ' ' + (item.subCategory || '')).toLowerCase();
      if (item.modelId) return item.modelId;
      if (['loafer', 'dress', 'formal', 'leather'].some(k => name.includes(k))) return 'loafers';
      if (['sandal', 'slide', 'open'].some(k => name.includes(k))) return 'sandals';
      if (['sneaker', 'trainer', 'runner', 'sport'].some(k => name.includes(k))) return 'sneakers';
      return 'sneakers';
    };

    // Update 3D Mannequin mapping
    if (!_activeDailyRecommendation.mannequinOutfit) {
      _activeDailyRecommendation.mannequinOutfit = {};
    }
    if (slot === 'top') {
      _activeDailyRecommendation.mannequinOutfit.top = mapToMannequinTop(chosen);
    } else if (slot === 'bottom') {
      _activeDailyRecommendation.mannequinOutfit.bottom = mapToMannequinBottom(chosen);
    } else if (slot === 'shoes') {
      _activeDailyRecommendation.mannequinOutfit.shoes = mapToMannequinShoes(chosen);
    }

    // Dynamic clean rationale without clashing terms and without ✦
    const topName = _activeDailyRecommendation.top?.name || 'top';
    const bottomName = _activeDailyRecommendation.bottom?.name || 'bottom';
    const shoeName = _activeDailyRecommendation.shoes ? _activeDailyRecommendation.shoes.name : 'footwear';
    const accessoryText = _activeDailyRecommendation.accessory ? ` and accented with your ${_activeDailyRecommendation.accessory.name}` : '';

    const lowerBot = bottomName.toLowerCase();
    const lowerTop = topName.toLowerCase();

    let aesthetic = 'clean everyday';
    if (lowerBot.includes('denim') || lowerBot.includes('jean')) {
      aesthetic = 'smart denim & ease';
    } else if (lowerTop.includes('blazer') || lowerBot.includes('trouser')) {
      aesthetic = 'structured modern tailoring';
    } else if (lowerTop.includes('kurta') || lowerTop.includes('kurti')) {
      aesthetic = 'refined heritage smart-casual';
    } else if (lowerBot.includes('chino') || lowerTop.includes('shirt')) {
      aesthetic = 'refined smart-casual';
    } else if (lowerBot.includes('skirt')) {
      aesthetic = 'fluid chic & balanced';
    } else if (lowerTop.includes('sweater') || lowerTop.includes('cardigan')) {
      aesthetic = 'cozy minimalist';
    }

    _activeDailyRecommendation.explanation = `Paired your ${topName} with the ${bottomName} for a ${aesthetic} aesthetic. Harmonized tonal contrast highlights clean tailoring, grounded with ${shoeName}${accessoryText}. Selected exclusively from your active wardrobe.`;

    // Re-score with Engine Harmony
    const ensemble = {
      top: _activeDailyRecommendation.top,
      bottom: _activeDailyRecommendation.bottom,
      shoes: _activeDailyRecommendation.shoes,
      accessories: _activeDailyRecommendation.accessory ? [_activeDailyRecommendation.accessory] : []
    };
    if (window.engineHarmonyInstance && typeof window.engineHarmonyInstance.scoreOutfit === 'function') {
      try {
        const report = window.engineHarmonyInstance.scoreOutfit(ensemble, { occasion: 'smart_casual' });
        if (report && typeof report.score === 'number') {
          _activeDailyRecommendation.harmonyScore = report.score;
          _activeDailyRecommendation.rating = report.score >= 90 ? 'Exceptional' : 'Harmonious';
          _activeDailyRecommendation.dominantHarmony = report.dominantHarmony;
          _activeDailyRecommendation.tier = report.tier;
          _activeDailyRecommendation.badge = report.badge;
          _activeDailyRecommendation.subScores = report.subScores;
          if (Array.isArray(report.strengths) && report.strengths.length > 0) {
            _activeDailyRecommendation.strengths = report.strengths;
          }
          if (Array.isArray(report.tips)) _activeDailyRecommendation.tips = report.tips;
          if (Array.isArray(report.feedback)) _activeDailyRecommendation.feedback = report.feedback;
        }
      } catch (err) {}
    }

    // Close modal & re-render
    closeChangeGarmentModal();
    renderDailyRecommendationCard(_activeDailyRecommendation);
    showToast(`✨ Changed ${slot} to "${chosen.name}" (${_activeDailyRecommendation.harmonyScore}% Synergy)`);
  }

  function tryOnRecommendedOutfit() {
    const rec = _activeDailyRecommendation;
    if (!rec || !rec.isAvailable) {
      showToast('⚠️ No active recommendation to try on');
      return;
    }

    // 1. Record recommendation in history so future days don't unnecessarily repeat
    saveStoredRecommendationHistory(rec);

    // 2. Map to 3D Mannequin categories
    const topModelId = rec.mannequinOutfit?.top || 'navy_shirt';
    const bottomModelId = rec.mannequinOutfit?.bottom || 'taupe_wide';
    const shoesModelId = rec.mannequinOutfit?.shoes || 'sneakers';

    // 3. Switch to 3D Studio screen
    goToScreen('today');

    // 4. Equip garments on 3D mannequin
    const applyToMannequin = () => {
      if (window.Studio3D && typeof window.Studio3D.equipGarment === 'function') {
        try {
          window.Studio3D.equipGarment('top', topModelId);
          window.Studio3D.equipGarment('bottom', bottomModelId);
          window.Studio3D.equipGarment('shoes', shoesModelId);
          if (typeof window.Studio3D.setCameraState === 'function') {
            window.Studio3D.setCameraState('STUDIO_OVERVIEW');
          }
        } catch (err) {
          console.warn('3D Studio equip warning:', err);
        }
      }
    };

    applyToMannequin();
    setTimeout(applyToMannequin, 150);

    // 5. Sync 2D outfit state & thumbnails
    state.selectedTop = rec.top;
    state.selectedBottom = rec.bottom;
    state.selectedShoes = rec.shoes;
    state.selectedAccessory = rec.accessory;
    state.curatedOutfit = {
      top: rec.top,
      bottom: rec.bottom,
      shoe: rec.shoes,
      accessory: rec.accessory
    };

    const reviewThumb = document.getElementById('serenReviewThumb');
    if (reviewThumb && rec.top?.photo) {
      reviewThumb.src = rec.top.photo;
    }

    // 6. Provide clear confirmation feedback
    showToast(`✨ Outfit "${rec.top.name} & ${rec.bottom.name}" applied to 3D mannequin!`);
  }

  function tryOnSpecificOutfit(topId, bottomId, shoeId) {
    const topItem = WARDROBE_ITEMS.find(i => i.id === topId || i.captureItemId === topId) || { id: topId || 'navy_shirt', name: 'Top', category: 'Tops', photo: 'assets/navy_shirt.jpg' };
    const bottomItem = WARDROBE_ITEMS.find(i => i.id === bottomId || i.captureItemId === bottomId) || { id: bottomId || 'taupe_wide', name: 'Bottom', category: 'Bottoms', photo: 'assets/beige_chinos.jpg' };
    const shoeItem = WARDROBE_ITEMS.find(i => i.id === shoeId || i.captureItemId === shoeId) || { id: shoeId || 'sneakers', name: 'Shoes', category: 'Shoes', photo: 'assets/white_sneakers.jpg' };

    state.selectedTop = topItem;
    state.selectedBottom = bottomItem;
    state.selectedShoes = shoeItem;
    state.curatedOutfit = { top: topItem, bottom: bottomItem, shoe: shoeItem };

    goToScreen('today');

    const apply = () => {
      if (window.Studio3D && typeof window.Studio3D.equipGarment === 'function') {
        try {
          window.Studio3D.equipGarment('top', topItem.id);
          window.Studio3D.equipGarment('bottom', bottomItem.id);
          window.Studio3D.equipGarment('shoes', shoeItem.id);
          if (typeof window.Studio3D.setCameraState === 'function') {
            window.Studio3D.setCameraState('STUDIO_OVERVIEW');
          }
        } catch (_) {}
      }
    };
    apply();
    setTimeout(apply, 150);
    showToast(`✨ Equipped outfit on 3D Mannequin!`);
  }

  function likeRecommendedOutfit(outfitId) {
    const key = `woobi_liked_${outfitId || 'today'}`;
    const wasLiked = localStorage.getItem(key) === 'true';
    const next = !wasLiked;
    try { localStorage.setItem(key, String(next)); } catch (_) {}
    const btn = document.getElementById(`recLikeBtn_${outfitId || 'today'}`);
    if (btn) {
      btn.classList.toggle('active', next);
      btn.innerHTML = next ? '<span>❤️</span> Liked' : '<span>❤️</span> Like Look';
    }
    showToast(next ? '❤️ Added to Liked Outfits!' : '🤍 Removed from Liked Outfits');
  }

  function saveRecommendedOutfit(outfitId) {
    const rec = _activeDailyRecommendation;
    if (rec && typeof savedLooksManager !== 'undefined' && savedLooksManager.saveLook) {
      savedLooksManager.saveLook({
        name: rec.title || 'Curated Daily Look',
        top: rec.top?.id || 'navy_shirt',
        bottom: rec.bottom?.id || 'taupe_wide',
        shoes: rec.shoes?.id || 'sneakers',
        accessory: rec.accessory?.id || 'leather_watch',
        harmonyScore: rec.harmonyScore || 95
      });
      state.savedLooks = savedLooksManager.getAllLooks();
      renderSavedLooks();
      showToast('🔖 Saved outfit to your Lookbook!');
    } else {
      showToast('🔖 Saved to collection!');
    }
  }

  function openCustomBuilderWithOutfit(topId, bottomId, shoeId) {
    const topItem = WARDROBE_ITEMS.find(i => i.id === topId);
    const bottomItem = WARDROBE_ITEMS.find(i => i.id === bottomId);
    const shoeItem = WARDROBE_ITEMS.find(i => i.id === shoeId);
    if (topItem) state.selectedTop = topItem;
    if (bottomItem) state.selectedBottom = bottomItem;
    if (shoeItem) state.selectedShoes = shoeItem;
    goToScreen('custom-builder');
    showToast('🛠️ Loaded outfit into Custom Builder');
  }

  function generateFallbackDailyRecommendation(wardrobeItems, dateStr, history) {
    const isTop = (i) => (i.category || '').toLowerCase() === 'tops' || isShirt(i);
    const isBot = (i) => (i.category || '').toLowerCase() === 'bottoms' || isPant(i);
    const isSho = (i) => (i.category || '').toLowerCase() === 'shoes' || isShoe(i);
    const isAcc = (i) => (i.category || '').toLowerCase() === 'accessories' || isAccessory(i);

    let tops = wardrobeItems.filter(i => isTop(i) && i.condition !== 'dirty');
    if (tops.length === 0) tops = wardrobeItems.filter(isTop);

    let bottoms = wardrobeItems.filter(i => isBot(i) && i.condition !== 'dirty');
    if (bottoms.length === 0) bottoms = wardrobeItems.filter(isBot);

    let shoes = wardrobeItems.filter(i => isSho(i) && i.condition !== 'dirty');
    if (shoes.length === 0) shoes = wardrobeItems.filter(isSho);

    const accessories = wardrobeItems.filter(isAcc);

    if (tops.length === 0 || bottoms.length === 0) {
      return { isAvailable: false, message: 'Need at least one top and one bottom.' };
    }

    let seed = 0;
    for (let i = 0; i < dateStr.length; i++) seed = ((seed << 5) - seed) + dateStr.charCodeAt(i);
    seed = Math.abs(seed);

    const d = new Date(dateStr + 'T12:00:00');
    const dayOfWeek = isNaN(d.getDay()) ? 1 : d.getDay();
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const titles = [
      'Effortless Minimalist Comfort',
      'Modern Structured Executive',
      'Clean Everyday Smart-Casual',
      'Refined Contemporary Chic',
      'Modern Monochrome & Warm Tones',
      'Relaxed Friday Tailoring',
      'Urban Leisure & Weekend Street'
    ];

    const chosenTop = tops[seed % tops.length];
    const chosenBottom = bottoms[(seed + 1) % bottoms.length];
    const chosenShoe = shoes.length > 0 ? shoes[(seed + 2) % shoes.length] : null;
    const chosenAcc = accessories.length > 0 ? accessories[(seed + 3) % accessories.length] : null;

    return {
      isAvailable: true,
      id: `rec_${dateStr}_${chosenTop.id}_${chosenBottom.id}`,
      date: dateStr,
      dayName: dayNames[dayOfWeek],
      formattedDate: d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' }),
      title: titles[dayOfWeek],
      vibe: 'Balanced & Coordinated',
      explanation: `Paired your ${chosenTop.name} with the ${chosenBottom.name} for a harmonious everyday silhouette. Selected exclusively from your active wardrobe.`,
      harmonyScore: 94 + (seed % 6),
      top: chosenTop,
      bottom: chosenBottom,
      shoes: chosenShoe,
      accessory: chosenAcc,
      mannequinOutfit: {
        top: chosenTop.name.toLowerCase().includes('blazer') ? 'blazer' : (chosenTop.name.toLowerCase().includes('cardigan') ? 'cardigan' : 'navy_shirt'),
        bottom: chosenBottom.name.toLowerCase().includes('denim') ? 'denim' : 'taupe_wide',
        shoes: chosenShoe && chosenShoe.name.toLowerCase().includes('loafer') ? 'loafers' : 'sneakers'
      }
    };
  }

  function serenWearGarment(cat, garmentId, is3D) {
    if (is3D && window.Studio3D) {
      let engineCat = 'top';
      if (cat === 'bottoms' || cat === 'bottom') engineCat = 'bottom';
      else if (cat === 'shoes' || cat === 'shoe') engineCat = 'shoes';
      else engineCat = 'top';

      const mappedId = garmentId === 'wide_linen' ? 'taupe_wide' : garmentId;
      window.Studio3D.equipGarment(engineCat, mappedId);
      window.Studio3D.setCameraState('STUDIO_OVERVIEW');

      const itemRecord = SEREN_GARMENTS.find(g => g.id === garmentId);
      const displayName = itemRecord ? itemRecord.name : garmentId.replace('_', ' ');
      showToast(`Equipped: ${displayName} ♡`);

      const thumb = document.getElementById('serenReviewThumb');
      if (thumb) {
        if (garmentId === 'cardigan') thumb.src = 'assets/style_casual.jpg';
        else if (garmentId === 'blazer') thumb.src = 'assets/smart_blazer.jpg';
        else if (garmentId === 'navy_shirt') thumb.src = 'assets/navy_shirt.jpg';
        else if (garmentId === 'striped_sweater') thumb.src = 'assets/style_casual.jpg';
        else if (garmentId === 'tank') thumb.src = 'assets/welcome_hero.jpg';
      }
    } else {
      showToast(`2D item selected. Previewing in wardrobe catalog.`);
    }

    setTimeout(() => {
      serenToggleWardrobe(false);
    }, 450);
  }


  // =========================================================================
  // 3D STUDIO WARDROBE DIRECT DRAG-TO-MANNEQUIN INTERACTION
  // =========================================================================
  let _s3dActiveGarment = null;
  let _s3dIsDragging = false;

  function start3DGarmentDrag(garmentData, startX, startY) {
    if (!garmentData) return;
    _s3dActiveGarment = garmentData;

    const ghost = document.getElementById('studio3dDragGhost');
    const ghostImg = document.getElementById('studio3dGhostImg');
    const ghostName = document.getElementById('studio3dGhostName');
    const dropTarget = document.getElementById('studio3dMannequinDropTarget');

    if (!ghost || !ghostImg || !dropTarget) return;

    ghostImg.src = garmentData.photo || 'assets/navy_shirt.jpg';
    if (ghostName) ghostName.textContent = garmentData.garmentName || 'Garment';

    ghost.style.left = (startX - 45) + 'px';
    ghost.style.top = (startY - 60) + 'px';
    ghost.classList.add('active');

    dropTarget.classList.add('active');
    _s3dIsDragging = true;

    const onMove = (e) => {
      if (!_s3dIsDragging) return;
      if (e.preventDefault && e.cancelable) e.preventDefault();

      const cx = e.touches ? e.touches[0].clientX : e.clientX;
      const cy = e.touches ? e.touches[0].clientY : e.clientY;

      ghost.style.left = (cx - 45) + 'px';
      ghost.style.top = (cy - 60) + 'px';

      const rect = dropTarget.getBoundingClientRect();
      const isOver = cx >= rect.left && cx <= rect.right && cy >= rect.top && cy <= rect.bottom;
      dropTarget.classList.toggle('hovering', isOver);
    };

    const onEnd = (e) => {
      if (!_s3dIsDragging) return;
      _s3dIsDragging = false;

      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onEnd);
      document.removeEventListener('touchmove', onMove);
      document.removeEventListener('touchend', onEnd);

      ghost.classList.remove('active');

      const cx = e.changedTouches ? e.changedTouches[0].clientX : e.clientX;
      const cy = e.changedTouches ? e.changedTouches[0].clientY : e.clientY;

      const rect = dropTarget.getBoundingClientRect();
      const isSuccess = cx >= rect.left && cx <= rect.right && cy >= rect.top && cy <= rect.bottom;
      dropTarget.classList.remove('active', 'hovering');

      if (isSuccess && _s3dActiveGarment) {
        equip3DGarmentToMannequin(_s3dActiveGarment);
      } else if (_s3dActiveGarment) {
        // Subtle hint or option to equip directly
        showToast(`Selected "${_s3dActiveGarment.garmentName}". Drop over mannequin to wear!`);
      }
    };

    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onEnd, { once: true });
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onEnd, { once: true });
  }

  function equip3DGarmentToMannequin(garmentData) {
    const garment = garmentData || _s3dActiveGarment;
    if (!garment) return;

    const engineCat = garment.engineCategory || (garment.garmentCategory === 'Bottoms' ? 'bottom' : 'top');
    const modelId = garment.modelId || 'navy_shirt';

    if (window.Studio3D && typeof window.Studio3D.equipGarment === 'function') {
      try {
        window.Studio3D.equipGarment(engineCat, modelId);
        window.Studio3D.setCameraState('STUDIO_OVERVIEW');
      } catch (err) {
        console.warn('Studio3D equip error:', err);
      }
    }

    const sparkles = document.getElementById('serenSparkles');
    if (sparkles) {
      sparkles.classList.add('active');
      setTimeout(() => sparkles.classList.remove('active'), 1400);
    }

    showToast(`✦ ${garmentData.garmentName} worn on Mannequin! ♡`);
  }

  function serenOpenStylingReview() {
    const modal = document.getElementById('serenReviewModal');
    if (!modal) return;

    // Dynamically calculate score & feedback based on worn 3D outfit
    const currentTop = (window.Studio3D && window.Studio3D.activeGarments) ? window.Studio3D.activeGarments.top : 'tank';
    const review = STYLING_REVIEWS[currentTop] || STYLING_REVIEWS['tank'];

    const scoreVal = document.getElementById('serenScoreVal');
    const scoreSummary = document.getElementById('serenScoreSummary');
    const worksList = document.getElementById('serenWorksList');
    const improveList = document.getElementById('serenImproveList');

    if (scoreVal) scoreVal.innerText = review.score;
    if (scoreSummary) scoreSummary.innerText = review.summary;
    if (worksList) {
      worksList.innerHTML = review.works.map(w => `<li>${w}</li>`).join('');
    }
    if (improveList) {
      improveList.innerHTML = review.improve.map(i => `<li>${i}</li>`).join('');
    }

    modal.classList.remove('hidden');
    if (window.Studio3D) window.Studio3D.setCameraState('MIRROR_VIEW');
  }

  function serenCloseReview() {
    const modal = document.getElementById('serenReviewModal');
    if (modal) modal.classList.add('hidden');
    if (window.Studio3D) window.Studio3D.setCameraState('STUDIO_OVERVIEW');
  }

  function serenApplySuggestion() {
    if (window.Studio3D) {
      const currentTop = window.Studio3D.activeGarments ? window.Studio3D.activeGarments.top : 'tank';
      const review = STYLING_REVIEWS[currentTop] || STYLING_REVIEWS['tank'];

      window.Studio3D.equipGarment('top', review.altTop || 'blazer');
      window.Studio3D.equipGarment('shoes', review.altShoe || 'loafers');
      window.Studio3D.setCameraState('STUDIO_OVERVIEW');

      showToast('Complementary styling suggestion applied! ✨');
    }
    serenCloseReview();
  }

    function serenSaveCurrentLook() {
    if (!savedLooksManager) {
      showToast('Saved Looks is currently unavailable.');
      return;
    }

    const selection = state.builderSelection || {};

    const selectedItems = [
      selection.top,
      selection.bottom,
      selection.shoe,
      selection.accessory
    ]
      .filter(Boolean)
      .map(item => ({
        id: item.id,
        name: item.name,
        category: item.category,
        photo: item.photo
      }));

    if (selectedItems.length === 0) {
      showToast('Please select at least one wardrobe item first.');
      return;
    }

    const date = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    });

    const currentOutfit = {
      date,
      occasion: 'Custom Outfit',
      items: selectedItems
    };

    const result = savedLooksManager.saveLook(
      `My Outfit - ${date}`,
      currentOutfit,
      {},
      ['Custom']
    );

    if (!result.success) {
      showToast(result.error || 'Could not save look.');
      return;
    }

    state.savedLooks = savedLooksManager.getAllLooks();
    renderSavedLooks();
    showToast('Look saved to your collection! ♡');
  }

  function serenCenterAction() {
    // Central Plus (+) action: Opens Clothing Capture category selector (Shirt, Pant, Shoe)
    openClothingCaptureMenu();
  }

  function onStudioCameraChanged(stateName) {
    const backBtn = document.getElementById('serenBackStudioBtn');
    const dragHint = document.getElementById('serenDragHint');
    const greeting = document.getElementById('serenFloatingGreeting');
    const tagline = document.querySelector('.seren-editorial-tagline-wrap');

    if (stateName === 'STUDIO_OVERVIEW') {
      if (backBtn) backBtn.classList.add('hidden');
      if (dragHint) dragHint.style.display = 'none';
      if (greeting) greeting.style.display = 'none';
      if (tagline) tagline.style.display = 'none';
    } else {
      if (backBtn) backBtn.classList.remove('hidden');
      if (dragHint) dragHint.style.display = 'none';
      if (greeting) greeting.style.display = 'none';
      if (tagline) tagline.style.display = 'none';
    }
  }

  function setStudioCamera(stateName) {
    if (window.Studio3D) {
      window.Studio3D.setCameraState(stateName);
    }
    onStudioCameraChanged(stateName);
  }

  function resetStudioView() {
    setStudioCamera('STUDIO_OVERVIEW');
    if (window.Studio3D) {
      window.Studio3D.setAvatarRotation(0);
      if (typeof window.Studio3D.resetCamera === 'function') {
        window.Studio3D.resetCamera();
      }
    }
  }

  function serenInteract(type) {
    if (type === 'vanity' || type === 'mirror') {
      serenOpenVanity(true);
    } else if (type === 'wardrobe') {
      serenToggleWardrobe(true);
    } else if (window.Studio3D) {
      if (typeof window.Studio3D.handleCanvasClick === 'function') {
        window.Studio3D.handleCanvasClick();
      }
    }
  }

  // =========================================================================
  // VANITY & PERSONALIZED AVATAR CUSTOMIZATION SYSTEM
  // =========================================================================
  function serenOpenVanity(forceOpen) {
    const sheet = document.getElementById('serenVanitySheet');
    if (!sheet) return;

    if (forceOpen === undefined) {
      sheet.classList.toggle('hidden');
    } else if (forceOpen) {
      sheet.classList.remove('hidden');
      if (window.Studio3D) window.Studio3D.setCameraState('VANITY_VIEW');
    } else {
      sheet.classList.add('hidden');
      if (window.Studio3D) window.Studio3D.setCameraState('STUDIO_OVERVIEW');
    }

    if (!sheet.classList.contains('hidden')) {
      const currentGender = (window.Studio3D && window.Studio3D.avatarConfig && window.Studio3D.avatarConfig.gender) || 'female';
      serenSyncAnatomyPanel(currentGender);
      serenUpdateTesterPills();
    }
  }

  function serenCloseVanity() {
    serenOpenVanity(false);
  }

  function serenSwitchVanityTab(tabName, btn) {
    document.querySelectorAll('.vanity-seg-tab').forEach(t => t.classList.remove('active'));
    if (btn) btn.classList.add('active');

    const appView = document.getElementById('vanityAppearanceView');
    const photoView = document.getElementById('vanityPhotoView');

    if (tabName === 'appearance') {
      if (appView) appView.style.display = 'block';
      if (photoView) photoView.style.display = 'none';
    } else {
      if (appView) appView.style.display = 'none';
      if (photoView) photoView.style.display = 'block';
    }
  }

  function toggleMannequinDropdown(event) {
    if (event) {
      event.stopPropagation();
      event.preventDefault();
    }
    const btn = document.getElementById('selectMannequinBtn');
    const menu = document.getElementById('mannequinDropdownMenu');
    if (!menu) return;

    const isOpen = menu.classList.contains('show');
    if (isOpen) {
      menu.classList.remove('show');
      if (btn) {
        btn.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
      }
    } else {
      menu.classList.add('show');
      if (btn) {
        btn.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    }
  }

  function selectMannequin(gender) {
    const targetGender = gender === 'male' || gender === 'masculine' ? 'male' : 'female';
    const maleOpt = document.getElementById('mannequinOptMale');
    const femaleOpt = document.getElementById('mannequinOptFemale');
    const menu = document.getElementById('mannequinDropdownMenu');
    const btn = document.getElementById('selectMannequinBtn');

    if (maleOpt && femaleOpt) {
      if (targetGender === 'male') {
        maleOpt.classList.add('active');
        femaleOpt.classList.remove('active');
      } else {
        femaleOpt.classList.add('active');
        maleOpt.classList.remove('active');
      }
    }

    if (menu) menu.classList.remove('show');
    if (btn) {
      btn.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    }

    if (window.Studio3D && typeof window.Studio3D.setMannequinGender === 'function') {
      window.Studio3D.setMannequinGender(targetGender);
    } else if (window.Studio3D && typeof window.Studio3D.setGenderPresentation === 'function') {
      window.Studio3D.setGenderPresentation(targetGender);
    }

    try {
      localStorage.setItem('woobi_mannequin_gender', targetGender);
    } catch (e) {}

    showToast(`Switched to ${targetGender === 'male' ? 'Male' : 'Female'} Mannequin.`);
  }

  // Close mannequin dropdown on outside click
  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
      const container = document.getElementById('mannequinDropdownContainer');
      if (container && !container.contains(e.target)) {
        const menu = document.getElementById('mannequinDropdownMenu');
        const btn = document.getElementById('selectMannequinBtn');
        if (menu) menu.classList.remove('show');
        if (btn) {
          btn.classList.remove('open');
          btn.setAttribute('aria-expanded', 'false');
        }
      }
    });
  }

  function setMannequinGender(gender) {
    return selectMannequin(gender);
  }

  // ===================================================================
  // FREE HYBRID METHOD 2 & 3: USER FACE 3D MORPH & TEXTURE BLENDING
  // ===================================================================
  let _selectedUserFaceImage = null;
  let _userFaceIntensity = 1.0;
  let _userFaceFlipY = false;
  let _userFaceFlipX = false;
  let _userFaceOffsetY = 0.0;
  let _userFaceOffsetX = 0.0;
  let _userFaceScale = 1.10;
  let _userFaceShowHair = true;
  let _userFaceCameraStream = null;
  let _isUserFaceCameraActive = false;

  function openUserFaceModal() {
    const menu = document.getElementById('mannequinDropdownMenu');
    if (menu) menu.classList.remove('show');
    const modal = document.getElementById('userFaceModal');
    if (modal) {
      modal.classList.remove('hidden');
    }
  }

  function closeUserFaceModal() {
    stopUserFaceCamera();
    const modal = document.getElementById('userFaceModal');
    if (modal) {
      modal.classList.add('hidden');
    }
  }

  async function toggleUserFaceCamera() {
    if (_isUserFaceCameraActive) {
      captureUserFaceFromCamera();
    } else {
      startUserFaceCamera();
    }
  }

  async function startUserFaceCamera() {
    const videoEl = document.getElementById('userFaceVideo');
    const emptyState = document.getElementById('userFaceEmptyState');
    const previewImg = document.getElementById('userFacePreviewImg');
    const ovalGuide = document.getElementById('userFaceOvalGuide');
    const btnLabel = document.getElementById('userFaceCameraBtnLabel');
    const btn = document.getElementById('btnUserFaceCameraAction');

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        _userFaceCameraStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 1080 }, height: { ideal: 1080 } }
        });
        if (videoEl) {
          videoEl.srcObject = _userFaceCameraStream;
          videoEl.classList.remove('hidden');
          videoEl.play();
        }
        if (emptyState) emptyState.classList.add('hidden');
        if (previewImg) previewImg.classList.add('hidden');
        if (ovalGuide) ovalGuide.classList.remove('hidden');

        _isUserFaceCameraActive = true;
        if (btnLabel) btnLabel.textContent = '📸 Snap Photo';
        if (btn) btn.classList.add('capturing');
        showToast('Camera active! Frame your face in the oval and tap "Snap Photo".');
      } catch (err) {
        console.warn('Live camera error, falling back to file picker:', err);
        showToast('Opening system camera...');
        triggerUserFaceGallery(true);
      }
    } else {
      triggerUserFaceGallery(true);
    }
  }

  function captureUserFaceFromCamera() {
    const videoEl = document.getElementById('userFaceVideo');
    const previewImg = document.getElementById('userFacePreviewImg');
    const emptyState = document.getElementById('userFaceEmptyState');

    if (!videoEl || !videoEl.videoWidth) {
      showToast('Camera initializing, please try again in a moment.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = videoEl.videoWidth;
    canvas.height = videoEl.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoEl, 0, 0);

    const img = new Image();
    img.onload = () => {
      _selectedUserFaceImage = img;
      if (previewImg) {
        previewImg.src = img.src;
        previewImg.classList.remove('hidden');
      }
      if (emptyState) emptyState.classList.add('hidden');
      stopUserFaceCamera();
      showToast('Selfie captured! Tap "Apply to Mannequin" to morph.');
    };
    img.src = canvas.toDataURL('image/jpeg', 0.95);
  }

  function stopUserFaceCamera() {
    const videoEl = document.getElementById('userFaceVideo');
    const ovalGuide = document.getElementById('userFaceOvalGuide');
    const btnLabel = document.getElementById('userFaceCameraBtnLabel');
    const btn = document.getElementById('btnUserFaceCameraAction');

    if (_userFaceCameraStream) {
      _userFaceCameraStream.getTracks().forEach(t => t.stop());
      _userFaceCameraStream = null;
    }
    if (videoEl) {
      videoEl.classList.add('hidden');
      videoEl.srcObject = null;
    }
    if (ovalGuide) ovalGuide.classList.add('hidden');
    _isUserFaceCameraActive = false;
    if (btnLabel) btnLabel.textContent = '📷 Take Selfie';
    if (btn) btn.classList.remove('capturing');
  }

  function triggerUserFaceGallery(forCapture = false) {
    const input = document.getElementById('userFaceGalleryInput');
    if (input) {
      if (forCapture) {
        input.setAttribute('capture', 'user');
      } else {
        input.removeAttribute('capture');
      }
      input.click();
    }
  }

  function updateUserFaceIntensity(val) {
    _userFaceIntensity = parseFloat(val) / 100.0;
    const label = document.getElementById('userFaceStrengthVal');
    if (label) label.textContent = `${Math.round(val)}%`;
  }

  function toggleUserFaceFlipY() {
    _userFaceFlipY = !_userFaceFlipY;
    const btn = document.getElementById('btnUserFaceFlipY');
    if (btn) btn.classList.toggle('active', _userFaceFlipY);
    showToast(_userFaceFlipY ? 'Orientation: Inverted' : 'Orientation: Right-Side Up');
    if (_selectedUserFaceImage) {
      applyUserFaceToMannequin(true);
    }
  }

  function toggleUserFaceFlipX() {
    _userFaceFlipX = !_userFaceFlipX;
    const btn = document.getElementById('btnUserFaceFlipX');
    if (btn) btn.classList.toggle('active', _userFaceFlipX);
    showToast(_userFaceFlipX ? 'Mirror: ON' : 'Mirror: OFF');
    if (_selectedUserFaceImage) {
      applyUserFaceToMannequin(true);
    }
  }

  function toggleUserFaceHair(checked) {
    _userFaceShowHair = checked;
    if (_selectedUserFaceImage) {
      applyUserFaceToMannequin(true);
    }
  }

  function updateUserFaceOffsetY(val) {
    _userFaceOffsetY = parseFloat(val);
    const label = document.getElementById('userFaceOffsetYVal');
    if (label) label.textContent = `${_userFaceOffsetY > 0 ? '+' : ''}${_userFaceOffsetY}`;
    if (_selectedUserFaceImage) {
      applyUserFaceToMannequin(true);
    }
  }

  function updateUserFaceOffsetX(val) {
    _userFaceOffsetX = parseFloat(val);
    const label = document.getElementById('userFaceOffsetXVal');
    if (label) label.textContent = `${_userFaceOffsetX > 0 ? '+' : ''}${_userFaceOffsetX}`;
    if (_selectedUserFaceImage) {
      applyUserFaceToMannequin(true);
    }
  }

  function updateUserFaceScale(val) {
    _userFaceScale = parseFloat(val) / 100.0;
    const label = document.getElementById('userFaceScaleVal');
    if (label) label.textContent = `${Math.round(val)}%`;
    if (_selectedUserFaceImage) {
      applyUserFaceToMannequin(true);
    }
  }

  function setFaceStatusBadge(msg, icon = '⏳', isWarning = false) {
    const badge = document.getElementById('userFaceStatusBadge');
    const iconEl = document.getElementById('userFaceStatusIcon');
    const textEl = document.getElementById('userFaceStatusText');
    if (!badge) return;
    if (!msg) {
      badge.classList.add('hidden');
      return;
    }
    badge.classList.remove('hidden');
    badge.classList.toggle('warning', !!isWarning);
    if (iconEl) iconEl.textContent = icon;
    if (textEl) textEl.textContent = msg;
  }

  function handleUserFaceFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    setFaceStatusBadge('Reading photograph...', '⏳', false);

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        _selectedUserFaceImage = img;
        stopUserFaceCamera();
        const previewImg = document.getElementById('userFacePreviewImg');
        const emptyState = document.getElementById('userFaceEmptyState');
        if (previewImg && emptyState) {
          previewImg.src = img.src;
          previewImg.classList.remove('hidden');
          emptyState.classList.add('hidden');
        }

        // Validate image quality immediately
        const studio = window.Studio3D || window.studio3d;
        const manager = studio?.personalizedAvatarManager ||
          (typeof window.WoobiAvatar?.PersonalizedAvatarManager === 'function' ? new window.WoobiAvatar.PersonalizedAvatarManager(studio) : null);

        if (manager && typeof manager.validateFaceImage === 'function') {
          const val = manager.validateFaceImage(img);
          if (!val.valid) {
            setFaceStatusBadge(val.reason, '⚠️', true);
            showToast(val.reason);
            return;
          } else {
            setFaceStatusBadge('✨ Portrait quality verified! Tap "Apply to Mannequin".', '✓', false);
          }
        } else {
          setFaceStatusBadge('✨ Face photo ready! Tap "Apply to Mannequin".', '✓', false);
        }
        showToast('Face photo loaded! Tap "Apply to Mannequin" to morph.');
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  function applyUserFaceToMannequin(isLiveTweak = false) {
    if (!_selectedUserFaceImage) {
      if (!isLiveTweak) showToast('Please take a selfie or choose a face photo first!');
      return;
    }

    if (!isLiveTweak) {
      setFaceStatusBadge('Reconstructing personalized 3D head...', '⏳', false);
    }

    const studio = window.Studio3D || window.studio3d;
    if (studio && typeof studio.applyUserFace === 'function') {
      const options = {
        intensity: _userFaceIntensity,
        flipY: _userFaceFlipY,
        flipX: _userFaceFlipX,
        offsetX: _userFaceOffsetX,
        offsetY: _userFaceOffsetY,
        scale: _userFaceScale,
        showHair: _userFaceShowHair,
        hideMannequinHair: !_userFaceShowHair
      };
      const success = studio.applyUserFace(_selectedUserFaceImage, options);
      if (success) {
        if (!isLiveTweak) {
          setFaceStatusBadge('✦ Personalized 3D head integrated seamlessly!', '✓', false);
          showToast('✦ Likeness applied! 3D structure morphed & face UV blended seamlessly.');
          if (typeof studio.setCameraState === 'function') {
            studio.setCameraState('STUDIO_OVERVIEW');
          }
          setTimeout(() => {
            closeUserFaceModal();
            setFaceStatusBadge(null);
          }, 800);
        }
      } else {
        if (!isLiveTweak) {
          setFaceStatusBadge('Could not fit head mesh onto mannequin skeleton.', '⚠️', true);
          showToast('Could not deform face. Ensure studio avatar is loaded.');
        }
      }
    } else {
      if (!isLiveTweak) showToast('3D Studio is initializing, please try again in a moment.');
    }
  }

  function resetUserFace() {
    stopUserFaceCamera();
    setFaceStatusBadge(null);
    const studio = window.Studio3D || window.studio3d;
    if (studio && typeof studio.resetUserFace === 'function') {
      studio.resetUserFace();
      _selectedUserFaceImage = null;
      const previewImg = document.getElementById('userFacePreviewImg');
      const emptyState = document.getElementById('userFaceEmptyState');
      if (previewImg && emptyState) {
        previewImg.classList.add('hidden');
        emptyState.classList.remove('hidden');
      }
      showToast('Mannequin restored to default pristine form.');
    }
  }

  function serenSetModelType(type, btn) {
    const isMale = (type === 'mannequin_male');
    const btnFemale = document.getElementById('btnQuickFemale');
    const btnMale = document.getElementById('btnQuickMale');
    if (btnFemale && btnMale) {
      btnFemale.classList.toggle('active', !isMale);
      btnMale.classList.toggle('active', isMale);
    }
    selectMannequin(isMale ? 'male' : 'female');
    if (window.Studio3D && typeof window.Studio3D.setModelType === 'function') {
      window.Studio3D.setModelType(type);
    }
    const label = type === 'mannequin_female' ? 'Female Mannequin by Astra' :
                  type === 'mannequin_male' ? 'Male Mannequin by Astra' : 'Stylized Avatar';
    showToast(`Display model set to ${label}.`);
  }

  function serenSetGender(gender, btn) {
    if (btn) {
      btn.parentElement.querySelectorAll('.vanity-chip').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
    }
    selectMannequin(gender);
    if (window.Studio3D && typeof window.Studio3D.setGenderPresentation === 'function') {
      window.Studio3D.setGenderPresentation(gender);
    }
    showToast(`Gender presentation set to ${gender}.`);
  }

  function toggleTestingDock(forceOpen) {
    const dock = document.getElementById('desktopTestingDock');
    const launcher = document.getElementById('dockMiniLauncher');
    if (!dock) return;

    if (forceOpen === true) {
      dock.classList.remove('collapsed');
      if (launcher) launcher.classList.add('hidden');
    } else if (forceOpen === false) {
      dock.classList.add('collapsed');
      if (launcher) launcher.classList.remove('hidden');
    } else {
      dock.classList.toggle('collapsed');
      if (launcher) {
        if (dock.classList.contains('collapsed')) launcher.classList.remove('hidden');
        else launcher.classList.add('hidden');
      }
    }
  }

  function setStudioMannequinAngle(deg, btn) {
    const rad = (parseFloat(deg) || 0) * (Math.PI / 180);
    if (window.Studio3D && typeof window.Studio3D.setAvatarRotation === 'function') {
      window.Studio3D.setAvatarRotation(rad);
    }
    if (btn) {
      document.querySelectorAll('.dock-angle-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    }
    showToast(`Inspecting mannequin at ${deg}° angle.`);
  }

  function resetToPerfectModelAvatar() {
    const isMale = (window.Studio3D && window.Studio3D.avatarConfig && window.Studio3D.avatarConfig.gender === 'male');

    if (window.Studio3D) {
      window.Studio3D.setAvatarRotation(0);
    }

    if (isMale) {
      // Natural Male High-Fashion Model Sizing:
      serenSetAnatomy('height', 1.85, 'male');
      serenSetAnatomy('weight', 78, 'male');
      serenSetAnatomy('waist', 70, 'male');
      serenSetBodyFat(18);
      if (window.Studio3D) window.Studio3D.setBodyProportions('athletic');
    } else {
      // Natural Female High-Fashion Runway Model Sizing:
      serenSetAnatomy('height', 1.75, 'female');
      serenSetAnatomy('weight', 56, 'female');
      serenSetAnatomy('waist', 70, 'female');
      serenSetBodyFat(20);
      if (window.Studio3D) window.Studio3D.setBodyProportions('slim_fit');
    }

    if (window.Studio3D) {
      window.Studio3D.updateBodyMeshScale();
      window.Studio3D.savePreferences();
    }

    const currentGender = isMale ? 'male' : 'female';
    serenSyncAnatomyPanel(currentGender);
    serenUpdateTesterPills();

    showToast(`✨ Reset to Natural Runway ${isMale ? 'Male' : 'Female'} Model Silhouette!`);
  }

  function resetToNormalBodyShape() {
    const isMale = (window.Studio3D && window.Studio3D.avatarConfig && window.Studio3D.avatarConfig.gender === 'male');

    if (window.Studio3D) {
      if (typeof window.Studio3D.resetAnatomyToNormal === 'function') {
        window.Studio3D.resetAnatomyToNormal();
      }
      window.Studio3D.setAvatarRotation(0);
    }

    // Reset Proportion Chips in Vanity Drawer
    document.querySelectorAll('#proportionChips .vanity-chip').forEach(btn => {
      if (btn.getAttribute('data-prop') === (isMale ? 'athletic' : 'slim_fit')) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    const currentGender = isMale ? 'male' : 'female';
    serenSyncAnatomyPanel(currentGender);
    serenUpdateTesterPills();

    showToast(`🔄 Reset to Natural ${isMale ? 'Male' : 'Female'} Mannequin Form!`);
  }

  function resetMannequinToStandards() {
    resetToNormalBodyShape();
  }

  function serenQuickSwitchGender(gender, btn) {
    const isMale = (gender === 'male' || gender === 'masculine');
    const targetGender = isMale ? 'male' : 'female';

    // Update floating quick toggle pill on the 3D stage
    const btnFemale = document.getElementById('btnQuickFemale');
    const btnMale = document.getElementById('btnQuickMale');
    if (btnFemale) btnFemale.classList.toggle('active', !isMale);
    if (btnMale) btnMale.classList.toggle('active', isMale);

    // Update vanity chips if present
    document.querySelectorAll('#vanityAppearanceView [data-gender]').forEach(c => {
      if (c.getAttribute('data-gender') === targetGender) c.classList.add('active');
      else c.classList.remove('active');
    });

    // Update model type chips if present
    document.querySelectorAll('#vanityAppearanceView [data-model]').forEach(c => {
      const m = c.getAttribute('data-model');
      if (m === `mannequin_${targetGender}`) c.classList.add('active');
      else c.classList.remove('active');
    });

    if (window.Studio3D && typeof window.Studio3D.setGenderPresentation === 'function') {
      window.Studio3D.setGenderPresentation(targetGender);
    }

    serenSyncAnatomyPanel(targetGender);
    serenUpdateTesterPills();

    showToast(`Switched to Natural ${isMale ? 'Male' : 'Female'} Mannequin.`);
  }

  function serenSetAnatomy(key, val, gender = null) {
    const activeGender = gender || (window.Studio3D && window.Studio3D.avatarConfig.gender === 'male' ? 'male' : 'female');
    const num = parseFloat(val);

    if (window.Studio3D && typeof window.Studio3D.setAnatomy === 'function') {
      window.Studio3D.setAnatomy(key, num, activeGender);
    }

    serenUpdateAnatomyLabel(key, num, activeGender);
    serenUpdateTesterPills();
  }

  function serenSyncAnatomyPanel(gender) {
    const isMale = (gender === 'male' || gender === 'masculine');

    // Sync Vanity drawer panels (if open)
    const fPanel = document.getElementById('femaleAnatomyPanel');
    const mPanel = document.getElementById('maleAnatomyPanel');
    if (fPanel) fPanel.style.display = isMale ? 'none' : 'block';
    if (mPanel) mPanel.style.display = isMale ? 'block' : 'none';

    if (window.Studio3D && window.Studio3D.avatarConfig && window.Studio3D.avatarConfig.anatomy) {
      const data = isMale ? window.Studio3D.avatarConfig.anatomy.male : window.Studio3D.avatarConfig.anatomy.female;
      if (data) {
        const prefix = isMale ? 'male' : 'female';
        Object.keys(data).forEach(k => {
          const val = data[k];
          const rawVal = k === 'height' ? Math.round(val * 100) : val;

          // Sync drawer slider
          const drawerSlider = document.getElementById(`${prefix}${k.charAt(0).toUpperCase() + k.slice(1)}Slider`);
          if (drawerSlider) drawerSlider.value = rawVal;

          serenUpdateAnatomyLabel(k, rawVal, prefix);
        });
      }
    }
  }

  function serenUpdateAnatomyLabel(key, val, gender) {
    const isMale = (gender === 'male' || gender === 'masculine');
    const prefix = isMale ? 'male' : 'female';
    const num = parseFloat(val);

    let text = '';
    if (key === 'height') {
      const cm = Math.round(num > 3 ? num : num * 100);
      const totalInches = cm / 2.54;
      const ft = Math.floor(totalInches / 12);
      const inches = Math.round(totalInches % 12);
      text = `${cm} cm (${ft}'${inches}")`;
    } else if (key === 'weight') {
      text = `${Math.round(num)} kg`;
    } else if (key === 'waist') {
      let desc = 'Natural Fit';
      if (num < 45) desc = 'Relaxed Fit';
      else if (num < 65) desc = 'Natural Fit';
      else if (num < 80) desc = 'Tailored Fit';
      else desc = isMale ? 'Athletic Fit' : 'Slim Fit';
      text = `${desc} (${Math.round(num)}%)`;
    }

    // Update Drawer label
    const drawerLabel = document.getElementById(`${prefix}${key.charAt(0).toUpperCase() + key.slice(1)}Val`);
    if (drawerLabel) drawerLabel.textContent = text;
  }

  function serenUpdateTesterPills() {
    if (!window.Studio3D || !window.Studio3D.avatarConfig) return;
    const cfg = window.Studio3D.avatarConfig;
    const isMale = (cfg.gender === 'male' || cfg.gender === 'masculine');
    const data = (cfg.anatomy && (isMale ? cfg.anatomy.male : cfg.anatomy.female)) || {};

    const heightVal = data.height ? Math.round(data.height * 100) : (isMale ? 180 : 170);
    const weightVal = data.weight ? Math.round(data.weight) : (isMale ? 78 : 58);
    const fatVal = Math.round(cfg.bodyFat ?? (isMale ? 20 : 25));

    // Update Dock Badges (in free space)
    const dockHeight = document.getElementById('dockHeightBadge');
    const dockWeight = document.getElementById('dockWeightBadge');
    const dockFat = document.getElementById('dockFatBadge');

    if (dockHeight) dockHeight.textContent = `${heightVal} cm`;
    if (dockWeight) dockWeight.textContent = `${weightVal} kg`;
    if (dockFat) dockFat.textContent = `${fatVal}%`;

    // Also update dock body fat label if present
    const dockFatVal = document.getElementById('dockBodyFatVal');
    if (dockFatVal) {
      let desc = 'Fit & Toned (15%)';
      if (fatVal < 15) desc = `Ultra Lean (${fatVal}%)`;
      else if (fatVal < 35) desc = `Slim & Fit (${fatVal}%)`;
      else if (fatVal < 65) desc = `Natural (${fatVal}%)`;
      else desc = `Full (${fatVal}%)`;
      dockFatVal.textContent = desc;
    }
  }

  function serenSetGender(gender, btn) {
    if (typeof serenQuickSwitchGender === 'function') {
      serenQuickSwitchGender(gender, btn);
    }
    selectMannequin(gender);
    if (window.Studio3D && typeof window.Studio3D.setGenderPresentation === 'function') {
      window.Studio3D.setGenderPresentation(gender);
    }
    showToast(`Gender presentation set to ${gender}.`);
  }

  function serenSetSkinTone(hex, btn) {
    if (btn) {
      document.querySelectorAll('#skinToneSwatches .skin-swatch').forEach(s => s.classList.remove('active'));
      btn.classList.add('active');
    }
    if (window.Studio3D) window.Studio3D.setSkinTone(hex);
  }

  function serenSetHairStyle(styleName, btn) {
    if (btn) {
      document.querySelectorAll('#hairStyleChips .vanity-chip').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
    }
    if (window.Studio3D) window.Studio3D.setHairstyle(styleName);
  }

  function serenSetHairColor(hex, btn) {
    if (btn) {
      document.querySelectorAll('#hairColorSwatches .skin-swatch').forEach(s => s.classList.remove('active'));
      btn.classList.add('active');
    }
    if (window.Studio3D) window.Studio3D.setHairColor(hex);
  }

  function serenSetProportions(preset, btn) {
    if (btn) {
      document.querySelectorAll('#proportionChips .vanity-chip').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
    }
    if (window.Studio3D) window.Studio3D.setBodyProportions(preset);
    showToast(`Body proportions adjusted to ${preset}.`);
  }

  function serenSetBodyFat(val) {
    const num = Math.max(0, Math.min(100, parseFloat(val) || 0));
    if (window.Studio3D && typeof window.Studio3D.setBodyFat === 'function') {
      window.Studio3D.setBodyFat(num);
    }
    const labelEl = document.getElementById('bodyFatVal');
    if (labelEl) {
      let desc = 'Fit & Toned (15%)';
      if (num < 15) desc = `Ultra Lean (${num}%)`;
      else if (num < 35) desc = `Slim & Fit (${num}%)`;
      else if (num < 65) desc = `Natural (${num}%)`;
      else desc = `Full (${num}%)`;
      labelEl.textContent = desc;
    }
    serenUpdateTesterPills();
  }

  function serenSetWaistDefinition(val) {
    const num = Math.max(0, Math.min(100, parseFloat(val) || 0));
    if (window.Studio3D && typeof window.Studio3D.setWaistDefinition === 'function') {
      window.Studio3D.setWaistDefinition(num);
    }
    const labelEl = document.getElementById('waistDefVal');
    if (labelEl) {
      let desc = 'Cinched (70%)';
      if (num < 30) desc = `Straight (${num}%)`;
      else if (num < 60) desc = `Natural (${num}%)`;
      else desc = `Cinched / Tailored (${num}%)`;
      labelEl.textContent = desc;
    }
    serenUpdateTesterPills();
  }

  function serenToggleAccessory(name, btn) {
    if (btn) {
      btn.classList.toggle('active');
      const isActive = btn.classList.contains('active');
      if (window.Studio3D) window.Studio3D.toggleAccessory(name, isActive);
      showToast(`${name.charAt(0).toUpperCase() + name.slice(1)} ${isActive ? 'equipped' : 'removed'}.`);
    }
  }

  function serenSaveAvatarCustomization() {
    if (window.Studio3D) {
      window.Studio3D.savePreferences();
    }
    serenCloseVanity();
    showToast('Avatar appearance saved to your profile! ✨');
  }

  // Consent-Based Photo Match Integration
  let currentDetectedPhotoTone = '#F3D5C6';
  let currentDetectedHairTone = '#1E120A';

  function serenHandlePhotoUpload(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
      const dataUrl = e.target.result;
      const previewImg = document.getElementById('photoPreviewImg');
      const dropzoneEmpty = document.getElementById('dropzoneEmpty');
      const dropzonePreview = document.getElementById('dropzonePreview');
      const analysisBox = document.getElementById('photoAnalysisBox');

      if (previewImg) previewImg.src = dataUrl;
      if (dropzoneEmpty) dropzoneEmpty.classList.add('hidden');
      if (dropzonePreview) dropzonePreview.classList.remove('hidden');

      // Local Canvas Tone Analysis (No server upload - 100% consent and privacy maintained)
      const img = new Image();
      img.onload = function () {
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 64;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, 64, 64);
        const p1 = ctx.getImageData(32, 28, 1, 1).data;
        const p2 = ctx.getImageData(32, 8, 1, 1).data;

        const toHex = (r, g, b) => '#' + [r, g, b].map(x => x.toString(16).padStart(2, '0')).join('');
        currentDetectedPhotoTone = toHex(p1[0], p1[1], p1[2]);
        currentDetectedHairTone = toHex(p2[0], p2[1], p2[2]);

        const skinEl = document.getElementById('detectedSkinColor');
        const hairEl = document.getElementById('detectedHairColor');
        if (skinEl) skinEl.style.background = currentDetectedPhotoTone;
        if (hairEl) hairEl.style.background = currentDetectedHairTone;

        if (analysisBox) analysisBox.classList.remove('hidden');
        showToast('✓ Photo analyzed locally with complete privacy.');
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }

  function serenApplyPhotoMatch() {
    if (window.Studio3D) {
      window.Studio3D.setSkinTone(currentDetectedPhotoTone);
      window.Studio3D.setHairColor(currentDetectedHairTone);
      window.Studio3D.savePreferences();
      showToast('Personalized likeness tones applied to 3D avatar! ✨');
    }
    serenCloseVanity();
  }

  function updateSerenGreeting() {
    const greetingTimeTag = document.getElementById('greetingTimeTag');
    if (!greetingTimeTag) return;
    const hour = new Date().getHours();
    let timeGreeting = 'Good morning';
    if (hour >= 12 && hour < 17) {
      timeGreeting = 'Good afternoon';
    } else if (hour >= 17) {
      timeGreeting = 'Good evening';
    }
    const userName = (state && state.profile && state.profile.name) ? state.profile.name : 'Suriya';
    greetingTimeTag.textContent = `${timeGreeting}, ${userName}`;
  }

  // =========================================================================
  // 9. DAILY OUTFIT-UPLOAD STREAK & COUNTDOWN TIMER SYSTEM
  // =========================================================================
  const STREAK_STORAGE_KEY = 'woobi_outfit_streak_v2';

  // Helper: Determine calendar monthly restore cycle key (refreshes on 3rd of every month)
  function getMonthlyRestoreCycleKey(dateObj) {
    const d = dateObj || new Date();
    const year = d.getFullYear();
    const month = d.getMonth(); // 0-indexed (0 = Jan, 9 = Oct)
    const day = d.getDate();

    if (day >= 3) {
      // Current cycle starts on 3rd of this month
      return `${year}-${String(month + 1).padStart(2, '0')}`;
    } else {
      // Prior cycle: belongs to cycle starting on 3rd of previous month
      const prev = new Date(year, month - 1, 3);
      return `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`;
    }
  }

  // ==========================================================================
  // DAILY OUTFIT STREAK, CAMERA, MEMORIES & CIRCULAR CALENDAR SYSTEM
  // ==========================================================================

  let currentCalYear = new Date().getFullYear();
  let currentCalMonth = new Date().getMonth(); // 0-indexed
  let cameraStream = null;
  let capturedPhotoDataUrl = null;

  function getStreakEngine() {
    if (typeof window !== 'undefined' && window.WoobiCore && window.WoobiCore.streak) {
      return window.WoobiCore.streak;
    }
    return null;
  }

  function getStreakStatusSafe(engine) {
    if (!engine) return null;
    if (typeof engine.getStatus === 'function') return engine.getStatus();
    if (typeof engine.getStreakStatus === 'function') return engine.getStreakStatus();
    return engine.state || null;
  }

  function initStreakState() {
    const engine = getStreakEngine();
    if (engine) {
      if (typeof localStorage !== 'undefined') {
        try {
          localStorage.removeItem('woobi_streak_user_mode');
        } catch (e) { }
      }

      state.streak = getStreakStatusSafe(engine);
      if (typeof engine.on === 'function') {
        engine.on('streak:updated', (data) => {
          state.streak = getStreakStatusSafe(engine);
          updateStreakUI();
          const modal = document.getElementById('streakDetailsModal');
          if (modal && !modal.classList.contains('hidden')) {
            renderStreakCalendar();
          }
        });
        engine.on('streak:broken', (data) => {
          state.streak = getStreakStatusSafe(engine);
          triggerFlameBlowoutAnimation();
          updateStreakUI();
          if (state.streak && state.streak.hasEarnedStreak && state.streak.savedPreviousStreak > 0) {
            setTimeout(() => showMissedStreakModal(), 1000);
          }
        });
        engine.on('streak:restored', () => {
          state.streak = getStreakStatusSafe(engine);
          updateStreakUI();
          const modal = document.getElementById('streakDetailsModal');
          if (modal && !modal.classList.contains('hidden')) {
            renderStreakCalendar();
          }
        });
      }
    } else {
      // Local fallback state while waiting for core engine
      if (!state.streak) {
        state.streak = {
          currentStreak: 0,
          bestStreak: 0,
          savedPreviousStreak: 0,
          isStreakBroken: false,
          hasEarnedStreak: false,
          uploadedToday: false,
          deadline: Date.now() + 24 * 3600 * 1000
        };
      }

      // Automatically hook into core engine as soon as module mounts
      if (typeof window !== 'undefined' && !window._coreStreakHookAttached) {
        window._coreStreakHookAttached = true;
        window.addEventListener('woobi:core:ready', () => {
          initStreakState();
        });
        let pollCount = 0;
        const poller = setInterval(() => {
          pollCount++;
          if (getStreakEngine()) {
            clearInterval(poller);
            initStreakState();
          } else if (pollCount > 40) {
            clearInterval(poller);
          }
        }, 50);
      }
    }

    // Start 1-second countdown ticker
    if (window._streakTicker) clearInterval(window._streakTicker);
    window._streakTicker = setInterval(tickStreakCountdown, 1000);

    // Initial UI render
    updateStreakUI();

    // Wire up header buttons directly for bulletproof responsiveness
    const streakBtn = document.getElementById('streakHeaderPill');
    if (streakBtn) {
      streakBtn.onclick = (e) => {
        if (e) e.stopPropagation();
        handleStreakIconClick();
      };
    }
    const cameraBtn = document.getElementById('streakCameraBtn');
    if (cameraBtn) {
      cameraBtn.onclick = (e) => {
        if (e) e.stopPropagation();
        openCameraModal();
      };
    }
    const galleryBtn = document.getElementById('streakGalleryBtn');
    if (galleryBtn) {
      galleryBtn.onclick = (e) => {
        if (e) e.stopPropagation();
        openMemoriesModal();
      };
    }
    const calendarBtn = document.getElementById('plannerCalendarBtn') || document.getElementById('streakCalendarBtn');
    if (calendarBtn) {
      calendarBtn.onclick = (e) => {
        if (e) e.stopPropagation();
        openWeeklyPlanner();
      };
    }
    const accountBtn = document.getElementById('streakAccountBtn');
    if (accountBtn) {
      accountBtn.onclick = (e) => {
        if (e) e.stopPropagation();
        goToScreen('profile');
      };
    }

    // Only show missed streak modal if user had earned a streak previously!
    if (state.streak && state.streak.isStreakBroken && state.streak.savedPreviousStreak > 0) {
      setTimeout(() => showMissedStreakModal(), 800);
    }
  }

  function tickStreakCountdown() {
    const engine = getStreakEngine();
    if (engine) {
      state.streak = getStreakStatusSafe(engine);
    }
    checkStreakUrgency();
    updateStreakUI();
  }

  function checkStreakUrgency() {
    const streak = state.streak;
    if (!streak || streak.isStreakBroken || streak.uploadedToday) return;

    const msRemaining = Math.max(0, streak.deadline - Date.now());
    const TWO_HOURS_MS = 2 * 3600 * 1000;

    if (msRemaining <= TWO_HOURS_MS && msRemaining > 0 && !streak.urgentReminderSent) {
      streak.urgentReminderSent = true;
      sendDailyNotification(
        '⚠️ 2 Hours Left on Your Outfit Streak!',
        `Only 2 hours left to snap today's outfit before your 🔥 ${streak.currentStreak}-day streak ends!`,
        true
      );
    }
  }

  function triggerFlameBlowoutAnimation() {
    const fireImg = document.getElementById('streakHeaderFireImg');
    const smokeImg = document.getElementById('streakHeaderSmokeImg');
    if (fireImg) fireImg.classList.add('hidden');
    if (smokeImg) smokeImg.classList.remove('hidden');

    const heroFire = document.getElementById('modalHeroFireImg');
    const heroSmoke = document.getElementById('modalHeroSmokeImg');
    if (heroFire) heroFire.classList.add('hidden');
    if (heroSmoke) heroSmoke.classList.remove('hidden');

    const pill = document.getElementById('streakHeaderPill');
    if (pill) pill.classList.remove('urgent', 'completed');
  }

  function triggerFlameReigniteAnimation() {
    const fireImg = document.getElementById('streakHeaderFireImg');
    const smokeImg = document.getElementById('streakHeaderSmokeImg');
    if (smokeImg) smokeImg.classList.add('hidden');
    if (fireImg) {
      fireImg.classList.remove('hidden');
      fireImg.style.animation = 'none';
      void fireImg.offsetWidth; // Trigger reflow
      fireImg.style.animation = 'realisticFlameFlicker 0.6s ease-in-out infinite alternate';
      setTimeout(() => {
        if (fireImg) fireImg.style.animation = 'realisticFlameFlicker 2.2s ease-in-out infinite alternate';
      }, 1200);
    }

    const pill = document.getElementById('streakHeaderPill');
    if (pill) pill.classList.remove('broken-streak');
  }

  function updateStreakUI() {
    const engine = getStreakEngine();
    let streak = null;
    if (engine) {
      streak = getStreakStatusSafe(engine);
      state.streak = streak;
    } else {
      streak = state.streak;
    }
    if (!streak) return;

    const count = typeof streak.currentStreak === 'number' ? streak.currentStreak : 0;
    const streakCountEl = document.getElementById('streakCount');
    const streakCountLabelEl = document.getElementById('streakCountLabel');
    const streakPillEl = document.getElementById('streakHeaderPill');
    const fireImg = document.getElementById('streakHeaderFireImg');
    const smokeImg = document.getElementById('streakHeaderSmokeImg');

    if (streakCountEl) streakCountEl.textContent = count;
    if (streakCountLabelEl) {
      streakCountLabelEl.textContent = '';
      streakCountLabelEl.classList.add('hidden');
    }

    // Determine current fire level for trio header icon
    let headerLevel = 1;
    if (engine && typeof engine.getFireLevel === 'function') {
      headerLevel = engine.getFireLevel(count);
    } else {
      if (count >= 100) headerLevel = 5;
      else if (count >= 50) headerLevel = 4;
      else if (count >= 30) headerLevel = 3;
      else if (count >= 10) headerLevel = 2;
      else headerLevel = 1;
    }

    // If streak is zero OR broken, place the bonfire in the home icon!
    const isBroken = Boolean(streak.isStreakBroken);
    const shouldShowBonfire = count === 0 || isBroken;

    if (shouldShowBonfire) {
      if (fireImg) fireImg.classList.add('hidden');
      if (smokeImg) smokeImg.classList.remove('hidden');
      if (streakPillEl) {
        streakPillEl.classList.add('broken-streak');
        streakPillEl.title = isBroken
          ? 'Streak broken! Click to restore your streak'
          : 'Daily Outfit Streak: 0 Streaks (Click to view calendar)';
      }
    } else {
      if (fireImg) {
        fireImg.classList.remove('hidden');
        fireImg.src = `assets/streak/fire_level_${headerLevel}.png`;
        fireImg.className = `streak-header-icon-img fire-lvl-${headerLevel}`;
      }
      if (smokeImg) smokeImg.classList.add('hidden');
      if (streakPillEl) {
        streakPillEl.classList.remove('broken-streak');
        streakPillEl.title = `Daily Outfit Streak: ${count} ${count === 1 ? 'Streak' : 'Streaks'} (Click to view calendar)`;
      }
    }
  }

  // --------------------------------------------------------------------------
  // WOOBI STREAK CALENDAR & CIRCULAR FIRE/SMOKE ANIMATION
  // --------------------------------------------------------------------------
  function handleStreakIconClick() {
    const engine = getStreakEngine();
    const status = getStreakStatusSafe(engine) || state.streak;

    // When streak is broken, clicking the wood and smoke icon opens the Restore option!
    if (status && status.isStreakBroken && status.hasEarnedStreak && status.savedPreviousStreak > 0) {
      showMissedStreakModal();
    } else {
      // Active streak opens the calendar
      openStreakModal();
    }
  }

  function openStreakModal() {
    const modal = document.getElementById('streakDetailsModal');
    if (!modal) return;
    const engine = getStreakEngine();
    // Default to reference October 2026 if user has not yet uploaded in November 2026
    if (engine && !engine.hasUploadedToday() && (!engine.memories || !engine.memories.some(m => m.date && m.date.startsWith('2026-11')))) {
      currentCalYear = 2026;
      currentCalMonth = 9; // October (0-indexed)
    }
    renderStreakCalendar();
    modal.classList.remove('hidden');
  }

  function closeStreakModal() {
    const modal = document.getElementById('streakDetailsModal');
    if (modal) modal.classList.add('hidden');
  }

  function prevCalendarMonth() {
    currentCalMonth -= 1;
    if (currentCalMonth < 0) {
      currentCalMonth = 11;
      currentCalYear -= 1;
    }
    renderStreakCalendar();
  }

  function nextCalendarMonth() {
    currentCalMonth += 1;
    if (currentCalMonth > 11) {
      currentCalMonth = 0;
      currentCalYear += 1;
    }
    renderStreakCalendar();
  }

  function renderStreakCalendar() {
    const engine = getStreakEngine();
    const streak = getStreakStatusSafe(engine) || state.streak || { currentStreak: 0 };
    const curStreak = typeof streak.currentStreak === 'number' ? streak.currentStreak : 0;

    let tierLevel = 1;
    let tierName = 'First Fire';
    if (engine && typeof engine.getFireLevel === 'function') {
      tierLevel = engine.getFireLevel(curStreak);
      tierName = engine.getFireLevelName(curStreak);
    } else {
      if (curStreak >= 100) { tierLevel = 5; tierName = 'Final Fire'; }
      else if (curStreak >= 50) { tierLevel = 4; tierName = 'Fourth Fire'; }
      else if (curStreak >= 30) { tierLevel = 3; tierName = 'Third Fire'; }
      else if (curStreak >= 10) { tierLevel = 2; tierName = 'Second Fire'; }
      else { tierLevel = 1; tierName = 'First Fire'; }
    }

    const tierTextEl = document.getElementById('calTierText');
    if (tierTextEl) {
      tierTextEl.textContent = `${curStreak} ${curStreak === 1 ? 'Day' : 'Days'} Streak • ${tierName}`;
    }
    const tierFlameIconEl = document.getElementById('calTierFlameIcon');
    if (tierFlameIconEl) {
      tierFlameIconEl.innerHTML = `<img src="assets/streak/fire_level_${tierLevel}.png?v=20261104_4" class="cal-pill-fire-img" alt="Flame" />`;
    }
    const badge = document.getElementById('calHeaderStreakBadge');
    if (badge) {
      badge.textContent = `🔥 ${curStreak}`;
    }

    let calData = null;
    if (engine && typeof engine.getMonthlyCalendarData === 'function') {
      calData = engine.getMonthlyCalendarData(currentCalYear, currentCalMonth);
    } else {
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      const firstDay = new Date(currentCalYear, currentCalMonth, 1).getDay();
      const totalDays = new Date(currentCalYear, currentCalMonth + 1, 0).getDate();
      const now = new Date();
      const isCurMonth = now.getFullYear() === currentCalYear && now.getMonth() === currentCalMonth;
      const todayDate = now.getDate();
      const days = [];
      let runningStreak = 0;
      let activeDays = 0;
      let brokenDays = 0;
      let upcomingDays = 0;

      for (let d = 1; d <= totalDays; d++) {
        let status = 'upcoming';
        let fireLvl = 1;
        if (isCurMonth && d === todayDate) {
          status = 'today';
          upcomingDays++;
        } else if (isCurMonth && d < todayDate) {
          status = 'completed';
          activeDays++;
          runningStreak++;
          if (runningStreak >= 100) fireLvl = 5;
          else if (runningStreak >= 50) fireLvl = 4;
          else if (runningStreak >= 30) fireLvl = 3;
          else if (runningStreak >= 10) fireLvl = 2;
          else fireLvl = 1;
        } else {
          upcomingDays++;
        }
        days.push({ day: d, status, fireLevel: fireLvl });
      }

      calData = {
        year: currentCalYear,
        month: currentCalMonth,
        monthName: monthNames[currentCalMonth],
        totalDays,
        firstDayOfWeek: firstDay,
        days,
        stats: { activeDays, brokenDays, upcomingDays }
      };
    }

    const titleEl = document.getElementById('streakCalMonthTitle');
    const gridEl = document.getElementById('streakCalendarGrid');
    const activeEl = document.getElementById('calActiveCount');
    const brokenEl = document.getElementById('calBrokenCount');
    const upcomingEl = document.getElementById('calUpcomingCount');

    if (titleEl) {
      titleEl.textContent = `${calData.monthName} ${calData.year} ▾`;
    }

    if (activeEl) activeEl.textContent = calData.stats.activeDays;
    if (brokenEl) brokenEl.textContent = calData.stats.brokenDays;
    if (upcomingEl) upcomingEl.textContent = calData.stats.upcomingDays;

    if (!gridEl) return;
    gridEl.innerHTML = '';
    gridEl.classList.add('recessed-tiles-grid');
    gridEl.style.display = 'grid';
    gridEl.style.gridTemplateColumns = 'repeat(7, 1fr)';

    // Helper: Creates high-performance animated SVG with flowing fire streaks
    function createFlowingFireElement(level = 1) {
      const wrap = document.createElement('div');
      wrap.className = `flowing-fire-wrap fire-lvl-${level}`;
      wrap.innerHTML = `
        <svg class="flowing-fire-svg" viewBox="0 0 38 46" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="flameOuterGrad" x1="19" y1="44" x2="19" y2="2" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#FF2E00"/>
              <stop offset="30%" stop-color="#FF6A00"/>
              <stop offset="70%" stop-color="#FFA600"/>
              <stop offset="100%" stop-color="#FFF3A5"/>
            </linearGradient>
            <linearGradient id="flameCoreGrad" x1="19" y1="42" x2="19" y2="16" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stop-color="#FF8A00"/>
              <stop offset="50%" stop-color="#FFDE3B"/>
              <stop offset="100%" stop-color="#FFFFFF"/>
            </linearGradient>
            <linearGradient id="flameStreakGrad" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stop-color="#FF4500" stop-opacity="0.1"/>
              <stop offset="45%" stop-color="#FFB800" stop-opacity="0.95"/>
              <stop offset="100%" stop-color="#FFFFE8" stop-opacity="0.1"/>
            </linearGradient>
          </defs>
          <ellipse cx="19" cy="39" rx="14" ry="6" fill="#FFA500" class="fire-ambient-glow"/>
          <path class="flame-body-path" fill="url(#flameOuterGrad)"
            d="M19 2 C16 9 9 16 9 27 C9 36 13 42 19 43 C25 42 29 36 29 27 C29 16 22 9 19 2 Z"/>
          <path class="fire-flowing-streak streak-left" fill="url(#flameStreakGrad)"
            d="M14 36 C12 30 11 23 17 15 C15 21 14 28 16 35 Z"/>
          <path class="fire-flowing-streak streak-right" fill="url(#flameStreakGrad)"
            d="M24 36 C26 30 27 23 21 15 C23 21 24 28 22 35 Z"/>
          <path class="fire-flowing-streak streak-center" fill="url(#flameStreakGrad)"
            d="M18 32 C16 24 18 14 19 5 C20 14 22 24 20 32 Z"/>
          <path class="flame-core-path" fill="url(#flameCoreGrad)"
            d="M19 21 C16 26 14 30 14 36 C14 41 16 42 19 42 C22 42 24 41 24 36 C24 30 22 26 19 21 Z"/>
          <circle cx="15" cy="20" r="1.1" fill="#FFF4A3" class="flowing-ember ember-1"/>
          <circle cx="23" cy="16" r="1.0" fill="#FFCF5C" class="flowing-ember ember-2"/>
          <circle cx="19" cy="9"  r="1.2" fill="#FFFFFF" class="flowing-ember ember-3"/>
        </svg>
      `;
      return wrap;
    }

    // 1. Render empty offset slots for start of month (soft recessed placeholder tiles)
    for (let i = 0; i < calData.firstDayOfWeek; i++) {
      const emptySlot = document.createElement('div');
      emptySlot.className = 'date-tile-empty-recessed streak-cal-slot-empty';
      gridEl.appendChild(emptySlot);
    }

    // 2. Render each day in 3D Recessed Tile format with circular Crater Sockets
    calData.days.forEach(dayInfo => {
      const tile = document.createElement('div');
      tile.className = `date-tile-recessed ${dayInfo.status}`;
      tile.title = `${calData.monthName} ${dayInfo.day}: ${dayInfo.status.toUpperCase()}`;

      // Date number at top-left
      const numSpan = document.createElement('span');
      numSpan.className = 'date-tile-num';
      numSpan.textContent = dayInfo.day;
      tile.appendChild(numSpan);

      // Inner circular crater socket
      const crater = document.createElement('div');
      crater.className = `crater-socket ${dayInfo.status}-crater`;

      if (dayInfo.status === 'completed') {
        const lvl = Math.min(5, Math.max(1, dayInfo.fireLevel || 1));
        const delay = ((dayInfo.day * 0.19) % 1.6).toFixed(2);

        const fireWrap = document.createElement('div');
        fireWrap.className = `streak-cell-fire-wrap fire-lvl-${lvl} burning-flow-active fire-shaking-active`;
        fireWrap.style.animationDelay = `${delay}s`;

        const fireImg = document.createElement('img');
        fireImg.src = `assets/streak/fire_level_${lvl}.png?v=20261104_3`;
        fireImg.alt = `Streak Fire Level ${lvl}`;
        fireImg.className = `streak-cell-fire-img fire-lvl-${lvl}-img`;
        fireImg.style.animationDelay = `${delay}s`;
        fireImg.onerror = () => {
          fireImg.src = 'assets/streak/reference_flame_sample.png';
        };

        fireWrap.appendChild(fireImg);
        crater.appendChild(fireWrap);
      } else if (dayInfo.status === 'missed') {
        const delay = ((dayInfo.day * 0.23) % 2.1).toFixed(2);

        const bonfireWrap = document.createElement('div');
        bonfireWrap.className = 'streak-cell-bonfire-wrap bonfire-smoke-active';
        bonfireWrap.style.animationDelay = `${delay}s`;

        const bonfireImg = document.createElement('img');
        bonfireImg.src = `assets/streak/bonfire_smoke.png?v=20261104_1`;
        bonfireImg.alt = 'Missed Bonfire Smoke';
        bonfireImg.className = 'crater-bonfire-img animated-bonfire-smoke';
        bonfireImg.style.animationDelay = `${delay}s`;
        bonfireImg.onerror = () => {
          bonfireImg.src = 'assets/streak/reference_campfire_sample.png';
        };

        bonfireWrap.appendChild(bonfireImg);
        crater.appendChild(bonfireWrap);
      } else if (dayInfo.status === 'today') {
        const dot = document.createElement('div');
        dot.className = 'today-pulse-dot';
        crater.appendChild(dot);
      }

      tile.appendChild(crater);

      // Interactive Click Handling
      tile.addEventListener('click', () => {
        if (dayInfo.status === 'completed' && dayInfo.memory) {
          openMemoryDetail(dayInfo.memory.id);
        } else if (dayInfo.status === 'today') {
          closeStreakModal();
          openCameraModal();
        } else if (dayInfo.status === 'missed') {
          showMissedStreakModal();
        } else {
          showToast(`📅 ${calData.monthName} ${dayInfo.day}: ${dayInfo.status.charAt(0).toUpperCase() + dayInfo.status.slice(1)}`);
        }
      });

      gridEl.appendChild(tile);
    });
  }

  // --------------------------------------------------------------------------
  // DAILY STREAK CAMERA & CAPTURE
  // --------------------------------------------------------------------------
  async function openCameraModal() {
    const modal = document.getElementById('outfitCameraModal');
    if (!modal) return;

    capturedPhotoDataUrl = null;

    // Reset controls visibility
    const liveControls = document.getElementById('cameraLiveControls');
    const reviewControls = document.getElementById('cameraReviewContainer');
    const previewImg = document.getElementById('cameraCapturedPreview');
    const videoEl = document.getElementById('cameraVideo');
    const fallbackCard = document.getElementById('cameraFallbackCard');
    const overlayFrame = document.getElementById('cameraOverlayFrame');

    if (liveControls) liveControls.classList.remove('hidden');
    if (reviewControls) reviewControls.classList.add('hidden');
    if (previewImg) previewImg.classList.add('hidden');
    if (overlayFrame) overlayFrame.classList.remove('hidden');

    // Update streak advance numbers in review
    const currVal = document.getElementById('cameraCurrentStreakVal');
    const newVal = document.getElementById('cameraNewStreakVal');
    const engine = getStreakEngine();
    const streak = getStreakStatusSafe(engine) || state.streak || { currentStreak: 0 };
    const curStreak = typeof streak.currentStreak === 'number' ? streak.currentStreak : 0;
    const isAlreadyLogged = engine && typeof engine.hasUploadedToday === 'function' ? engine.hasUploadedToday() : false;

    if (currVal) currVal.textContent = curStreak;
    if (newVal) {
      newVal.textContent = isAlreadyLogged ? curStreak : (curStreak + 1);
    }

    const dupWarning = document.getElementById('cameraDuplicateWarning');
    const btnConfirm = document.getElementById('btnConfirmCapturedOutfit');

    if (dupWarning) {
      dupWarning.classList.toggle('hidden', !isAlreadyLogged);
      if (isAlreadyLogged) {
        dupWarning.innerHTML = `<span>✨ Streak for today completed (🔥 ${curStreak} ${curStreak === 1 ? 'Streak' : 'Streaks'}). Extra photos are saved to your Gallery!</span>`;
      }
    }
    if (btnConfirm) {
      btnConfirm.disabled = false;
      btnConfirm.textContent = isAlreadyLogged ? 'Add Photo to Gallery 📸' : 'Confirm & Log Outfit 🔥';
    }

    modal.classList.remove('hidden');

    // Initialize Camera Stream
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        cameraStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 1080 }, height: { ideal: 1440 } }
        });
        if (videoEl) {
          videoEl.srcObject = cameraStream;
          videoEl.classList.remove('hidden');
          videoEl.play();
        }
        if (fallbackCard) fallbackCard.classList.add('hidden');
      } catch (err) {
        console.warn('Camera stream inaccessible, activating fallback:', err.message);
        if (videoEl) videoEl.classList.add('hidden');
        if (fallbackCard) fallbackCard.classList.remove('hidden');
      }
    } else {
      if (videoEl) videoEl.classList.add('hidden');
      if (fallbackCard) fallbackCard.classList.remove('hidden');
    }
  }

  function closeCameraModal() {
    const modal = document.getElementById('outfitCameraModal');
    if (modal) modal.classList.add('hidden');

    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      cameraStream = null;
    }
  }

  let activeExportMemoryId = null;
  let activeDetailMemoryId = null;

  async function downloadPhoto(url, filename = 'woobi-outfit.jpg') {
    if (!url) return;
    try {
      if (url.startsWith('data:')) {
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showToast('✓ Saved to gallery');
        return;
      }
      const res = await fetch(url);
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);
      showToast('✓ Saved to gallery');
    } catch (err) {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.target = '_blank';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast('✓ Saved to gallery');
    }
  }

  async function sharePhoto(url, title = 'Woobi Daily Outfit') {
    if (!url) {
      showToast('No photo available to share');
      return;
    }
    if (navigator.share) {
      try {
        let filesToShare = null;
        try {
          const res = await fetch(url);
          const blob = await res.blob();
          const mimeType = blob.type || 'image/jpeg';
          const ext = mimeType.includes('png') ? 'png' : 'jpg';
          const file = new File([blob], `woobi-outfit.${ext}`, { type: mimeType });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            filesToShare = [file];
          }
        } catch (e) {
          // File conversion fallback
        }

        const shareData = filesToShare ? {
          title: title,
          text: 'My Woobi daily outfit streak!',
          files: filesToShare
        } : {
          title: title,
          text: 'My Woobi daily outfit streak!',
          url: window.location.href
        };

        await navigator.share(shareData);
      } catch (err) {
        if (err.name !== 'AbortError') {
          showToast('Sharing not available or cancelled');
        }
      }
    } else {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(url.startsWith('http') ? url : window.location.href);
          showToast('Link copied to clipboard');
        } catch (e) {
          showToast('Sharing not supported on this browser');
        }
      } else {
        showToast('Sharing not supported on this browser');
      }
    }
  }

  function saveStreakPhotoRecord() {
    if (!capturedPhotoDataUrl) return;
    const engine = getStreakEngine();
    if (engine) {
      engine.recordDailyOutfitUpload({
        photoUrl: capturedPhotoDataUrl,
        note: 'Daily Outfit'
      });
      triggerFlameReigniteAnimation();
      updateStreakUI();
    }
  }

  async function downloadCapturedPhoto() {
    if (!capturedPhotoDataUrl) {
      showToast('No captured photo to download');
      return;
    }
    await downloadPhoto(capturedPhotoDataUrl, `woobi-streak-${Date.now()}.jpg`);
  }

  async function shareCapturedPhoto() {
    if (!capturedPhotoDataUrl) {
      showToast('No captured photo to share');
      return;
    }
    await sharePhoto(capturedPhotoDataUrl, 'My Daily Outfit Streak 🔥');
  }

  function captureCameraSnapshot() {
    const videoEl = document.getElementById('cameraVideo');
    const canvas = document.getElementById('cameraCanvas');
    const previewImg = document.getElementById('cameraCapturedPreview');
    const overlayFrame = document.getElementById('cameraOverlayFrame');
    const liveControls = document.getElementById('cameraLiveControls');
    const reviewControls = document.getElementById('cameraReviewContainer');

    if (!videoEl || !canvas || videoEl.classList.contains('hidden') || !videoEl.videoWidth) {
      // Fallback: load curated outfit look
      loadSampleOutfitLook();
      return;
    }

    canvas.width = videoEl.videoWidth;
    canvas.height = videoEl.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

    capturedPhotoDataUrl = canvas.toDataURL('image/jpeg', 0.9);
    if (previewImg) {
      previewImg.src = capturedPhotoDataUrl;
      previewImg.classList.remove('hidden');
    }

    if (videoEl) videoEl.classList.add('hidden');
    if (overlayFrame) overlayFrame.classList.add('hidden');
    if (liveControls) liveControls.classList.add('hidden');
    if (reviewControls) reviewControls.classList.remove('hidden');

    saveStreakPhotoRecord();
  }

  function triggerFileInputClick() {
    const fileInput = document.getElementById('outfitPhotoInput');
    if (fileInput) {
      fileInput.value = '';
      fileInput.click();
    }
  }

  function handleOutfitPhotoSelected(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
      capturedPhotoDataUrl = e.target.result;
      const previewImg = document.getElementById('cameraCapturedPreview');
      const videoEl = document.getElementById('cameraVideo');
      const overlayFrame = document.getElementById('cameraOverlayFrame');
      const fallbackCard = document.getElementById('cameraFallbackCard');
      const liveControls = document.getElementById('cameraLiveControls');
      const reviewControls = document.getElementById('cameraReviewContainer');

      if (previewImg) {
        previewImg.src = capturedPhotoDataUrl;
        previewImg.classList.remove('hidden');
      }
      if (videoEl) videoEl.classList.add('hidden');
      if (fallbackCard) fallbackCard.classList.add('hidden');
      if (overlayFrame) overlayFrame.classList.add('hidden');
      if (liveControls) liveControls.classList.add('hidden');
      if (reviewControls) reviewControls.classList.remove('hidden');

      saveStreakPhotoRecord();
    };
    reader.readAsDataURL(file);
  }

  function loadSampleOutfitLook() {
    const samples = [
      { img: 'assets/navy_shirt.jpg', note: 'Tailored Navy Oxford & Sand Chinos' },
      { img: 'assets/white_linen_shirt.jpg', note: 'Relaxed White Linen Classic' },
      { img: 'assets/smart_blazer.jpg', note: 'Executive Structured Autumn Blazer' },
      { img: 'assets/terracotta_tee.jpg', note: 'Casual Earth Tone Terracotta Tee' },
      { img: 'assets/indigo_kurti.jpg', note: 'Festive Indigo Silk Ensemble' }
    ];
    const picked = samples[Math.floor(Math.random() * samples.length)];
    capturedPhotoDataUrl = picked.img;

    const previewImg = document.getElementById('cameraCapturedPreview');
    const noteInput = document.getElementById('cameraOutfitNoteInput');
    const videoEl = document.getElementById('cameraVideo');
    const overlayFrame = document.getElementById('cameraOverlayFrame');
    const fallbackCard = document.getElementById('cameraFallbackCard');
    const liveControls = document.getElementById('cameraLiveControls');
    const reviewControls = document.getElementById('cameraReviewContainer');

    if (previewImg) {
      previewImg.src = capturedPhotoDataUrl;
      previewImg.classList.remove('hidden');
    }
    if (noteInput) noteInput.value = picked.note;

    if (videoEl) videoEl.classList.add('hidden');
    if (fallbackCard) fallbackCard.classList.add('hidden');
    if (overlayFrame) overlayFrame.classList.add('hidden');
    if (liveControls) liveControls.classList.add('hidden');
    if (reviewControls) reviewControls.classList.remove('hidden');

    saveStreakPhotoRecord();
  }

  function retakeCameraPhoto() {
    capturedPhotoDataUrl = null;
    const previewImg = document.getElementById('cameraCapturedPreview');
    const videoEl = document.getElementById('cameraVideo');
    const overlayFrame = document.getElementById('cameraOverlayFrame');
    const liveControls = document.getElementById('cameraLiveControls');
    const reviewControls = document.getElementById('cameraReviewContainer');

    if (previewImg) previewImg.classList.add('hidden');
    if (videoEl) videoEl.classList.remove('hidden');
    if (overlayFrame) overlayFrame.classList.remove('hidden');
    if (liveControls) liveControls.classList.remove('hidden');
    if (reviewControls) reviewControls.classList.add('hidden');
  }

  function confirmCapturedOutfit() {
    const engine = getStreakEngine();
    const noteInput = document.getElementById('cameraOutfitNoteInput');
    const note = noteInput ? noteInput.value : '';

    if (!engine) {
      showToast('⚠️ Streak state engine initializing...');
      return;
    }

    const res = engine.recordDailyOutfitUpload({
      photoUrl: capturedPhotoDataUrl || 'assets/welcome_hero.jpg',
      note: note.trim()
    });

    closeCameraModal();
    triggerFlameReigniteAnimation();
    updateStreakUI();

    if (!res.success && res.alreadyUploaded) {
      showToast(`📸 Outfit photo added to Gallery! Streak remains at ${res.streak} (1 per day).`);
      return;
    }

    showToast(`🔥 Streak increased to ${res.streak}! Outfit memory saved!`);
  }

  // --------------------------------------------------------------------------
  // OUTFIT MEMORIES GALLERY & LIGHTBOX
  // --------------------------------------------------------------------------
  function openMemoriesModal() {
    renderOutfitMemories();
    const modal = document.getElementById('outfitMemoriesModal');
    if (modal) modal.classList.remove('hidden');
  }

  function closeMemoriesModal() {
    const modal = document.getElementById('outfitMemoriesModal');
    if (modal) modal.classList.add('hidden');
  }

  function openPhotoExportModal(memoryId) {
    activeExportMemoryId = memoryId || activeDetailMemoryId;
    const modal = document.getElementById('photoExportModal');
    if (modal) {
      modal.style.zIndex = '1500';
      modal.classList.remove('hidden');
    }
  }

  function closeExportModal(e) {
    if (e && e.target && e.target.closest('.export-modal-sheet') && !e.target.closest('.btn-export-sheet-cancel')) {
      return;
    }
    const modal = document.getElementById('photoExportModal');
    if (modal) {
      modal.classList.add('hidden');
    }
    activeExportMemoryId = null;
  }

  function getActiveDetailMemoryId() {
    return activeDetailMemoryId;
  }

  async function savePhotoToGallery(memoryId) {
    const id = memoryId || activeDetailMemoryId || activeExportMemoryId;
    const engine = getStreakEngine();
    const memory = (engine && engine.memories) ? engine.memories.find(m => m.id === id) : null;
    const url = memory ? memory.photoUrl : (capturedPhotoDataUrl || 'assets/welcome_hero.jpg');
    await downloadPhoto(url, `woobi-outfit-${id || Date.now()}.jpg`);
  }

  async function saveDetailPhotoToGallery() {
    await savePhotoToGallery(activeDetailMemoryId);
  }

  async function shareDetailPhoto() {
    const id = activeDetailMemoryId;
    const engine = getStreakEngine();
    const memory = (engine && engine.memories) ? engine.memories.find(m => m.id === id) : null;
    const url = memory ? memory.photoUrl : (capturedPhotoDataUrl || 'assets/welcome_hero.jpg');
    const title = memory ? (memory.note || 'Woobi Outfit Memory') : 'Woobi Outfit Memory';
    await sharePhoto(url, title);
  }

  async function downloadExportPhoto(memoryId) {
    const id = memoryId || activeExportMemoryId || activeDetailMemoryId;
    await savePhotoToGallery(id);
    closeExportModal();
  }

  async function shareExportPhoto(memoryId) {
    const id = memoryId || activeExportMemoryId || activeDetailMemoryId;
    const engine = getStreakEngine();
    const memory = (engine && engine.memories) ? engine.memories.find(m => m.id === id) : null;
    const url = memory ? memory.photoUrl : (capturedPhotoDataUrl || 'assets/welcome_hero.jpg');
    const title = memory ? (memory.note || 'Woobi Outfit Memory') : 'Woobi Outfit Memory';
    await sharePhoto(url, title);
    closeExportModal();
  }

  function renderOutfitMemories() {
    const engine = getStreakEngine();
    const memories = (engine && typeof engine.getAllMemories === 'function') ? engine.getAllMemories() : [];
    const gridEl = document.getElementById('memoriesGridContainer');
    const countBadge = document.getElementById('memoriesTotalCountBadge');

    if (countBadge) countBadge.textContent = `${memories.length} Memories Logged`;
    if (!gridEl) return;

    gridEl.innerHTML = '';

    if (memories.length === 0) {
      gridEl.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 40px 10px; color: #8C755E;">
          <span style="font-size: 2.2rem; display: block; margin-bottom: 8px;">📷</span>
          <p style="font-size: 0.9rem; margin: 0;">No memories logged yet. Snap your first outfit today to start your streak!</p>
        </div>
      `;
      return;
    }

    memories.forEach(mem => {
      const card = document.createElement('div');
      card.className = 'memory-card';
      card.innerHTML = `
        <div class="memory-thumb-wrap">
          <img src="${mem.photoUrl}" class="memory-thumb-img" alt="${mem.note}" />
          <span class="memory-streak-badge">Day ${mem.streakDay || 1} 🔥</span>
        </div>
        <div class="memory-card-meta">
          <span class="memory-card-date">${formatReadableDate(mem.date)}</span>
          <span class="memory-card-note">${mem.note || 'Outfit Look'}</span>
          <button type="button" class="btn-memory-save-gallery" onclick="event.stopPropagation(); app.savePhotoToGallery('${mem.id}')" title="Save to Gallery">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
              <polyline points="17 8 12 3 7 8"/>
              <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            <span>Save to Gallery</span>
          </button>
        </div>
      `;
      card.addEventListener('click', () => openMemoryDetail(mem.id));
      gridEl.appendChild(card);
    });
  }

  function formatReadableDate(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const d = new Date(parts[0], parseInt(parts[1], 10) - 1, parts[2]);
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
    }
    return dateStr;
  }

  function openMemoryDetail(memoryId) {
    const engine = getStreakEngine();
    if (!engine) return;

    activeDetailMemoryId = memoryId;
    const memory = engine.memories.find(m => m.id === memoryId) || engine.memories[0];
    if (!memory) return;

    const modal = document.getElementById('memoryDetailModal');
    const imgEl = document.getElementById('memoryDetailImg');
    const dateTitle = document.getElementById('memoryDetailDateTitle');
    const streakTag = document.getElementById('memoryDetailStreakTag');
    const noteEl = document.getElementById('memoryDetailNote');
    const timeEl = document.getElementById('memoryDetailTimestamp');

    if (imgEl) imgEl.src = memory.photoUrl;
    if (dateTitle) dateTitle.textContent = formatReadableDate(memory.date);
    if (streakTag) streakTag.textContent = `Day ${memory.streakDay || 1} 🔥`;
    if (noteEl) noteEl.textContent = memory.note || 'Daily Outfit Look';
    if (timeEl) timeEl.textContent = `Logged on ${memory.date}`;

    if (modal) {
      modal.style.zIndex = '1400';
      modal.classList.remove('hidden');
    }
  }

  function closeMemoryDetailModal() {
    const modal = document.getElementById('memoryDetailModal');
    if (modal) modal.classList.add('hidden');
  }

  // --------------------------------------------------------------------------
  // MISSED STREAK & MONTHLY RESTORATION LOGIC
  // --------------------------------------------------------------------------
  function showMissedStreakModal() {
    const streak = state.streak;
    // DO NOT show lost streak to new user who has never earned one!
    if (!streak || !streak.hasEarnedStreak || (streak.currentStreak === 0 && streak.savedPreviousStreak === 0)) {
      return;
    }

    const modal = document.getElementById('missedStreakModal');
    if (!modal) return;
    modal.style.zIndex = '1400';

    const lostCountEl = document.getElementById('missedStreakLostCount');
    const statusCard = document.getElementById('restoreStatusCard');
    const statusIcon = document.getElementById('restoreStatusIcon');
    const statusTitle = document.getElementById('restoreStatusTitle');
    const statusSubtitle = document.getElementById('restoreStatusSubtitle');
    const btnRestore = document.getElementById('btnRestoreStreak');

    if (lostCountEl) lostCountEl.textContent = `${streak.savedPreviousStreak || 1} Days`;

    const engine = getStreakEngine();
    const isEligible = engine ? engine.isMonthlyRestoreAvailable() : true;
    const nextRefresh = engine ? engine.getNextRestoreRefreshDateStr() : 'the 3rd';

    if (isEligible) {
      if (statusCard) statusCard.classList.remove('ineligible');
      if (statusIcon) statusIcon.textContent = '✨';
      if (statusTitle) statusTitle.textContent = 'Monthly Restoration Available!';
      if (statusSubtitle) statusSubtitle.textContent = 'You have 1 free restore for this monthly cycle. (Refreshes on the 3rd of every month)';
      if (btnRestore) {
        btnRestore.disabled = false;
        btnRestore.textContent = `Restore Streak (${streak.savedPreviousStreak || 1} Days) 🔥`;
      }
    } else {
      if (statusCard) statusCard.classList.add('ineligible');
      if (statusIcon) statusIcon.textContent = '🔒';
      if (statusTitle) statusTitle.textContent = 'Monthly Restore Used for this Cycle';
      if (statusSubtitle) statusSubtitle.textContent = `Your free restore refreshes on ${nextRefresh}.`;
      if (btnRestore) {
        btnRestore.disabled = true;
        btnRestore.textContent = `Restore Used (Refreshes ${nextRefresh})`;
      }
    }

    modal.classList.remove('hidden');
  }

  function closeMissedStreakModal() {
    const modal = document.getElementById('missedStreakModal');
    if (modal) modal.classList.add('hidden');
  }

  function restoreMonthlyStreak() {
    const engine = getStreakEngine();
    if (!engine) return;

    if (!engine.isMonthlyRestoreAvailable()) {
      showToast(`⚠️ Monthly restore unavailable: Already used for this calendar month. Refreshes on ${engine.getNextRestoreRefreshDateStr()}.`);
      return;
    }

    const previousStreak = engine.state.savedPreviousStreak || 1;
    const confirmed = window.confirm(
      `Restore your previous streak of ${previousStreak} days?\n\nNote: You can only restore your streak once per calendar month.`
    );
    if (!confirmed) return;

    const res = engine.restoreMonthlyStreak();
    if (!res.success) {
      showToast(`⚠️ ${res.error || 'Monthly restore unavailable.'}`);
      return;
    }

    closeMissedStreakModal();
    triggerFlameReigniteAnimation();
    updateStreakUI();
    renderStreakCalendar();
    showToast(`✨ Streak restored to ${res.streak} days! Your burning flame is back! 🔥`);
  }

  function startNewStreak() {
    const engine = getStreakEngine();
    if (engine) engine.startFreshStreak();

    closeMissedStreakModal();
    updateStreakUI();
    showToast('Starting a fresh streak! Upload today\'s outfit to light your 🔥 flame.');
  }

  // --------------------------------------------------------------------------
  // DAILY NOTIFICATIONS & REMINDER SYSTEM
  // --------------------------------------------------------------------------
  function sendDailyNotification(title, body, isUrgent) {
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(title, { body, icon: 'assets/streak_fire.jpg' });
      } catch (e) {
        console.warn('System notification error', e);
      }
    }

    const banner = document.getElementById('inAppReminderBanner');
    const titleEl = document.getElementById('reminderBannerTitle');
    const bodyEl = document.getElementById('reminderBannerBody');
    const iconEl = document.getElementById('reminderBannerIcon');

    if (titleEl) titleEl.textContent = title;
    if (bodyEl) bodyEl.textContent = body;
    if (iconEl) iconEl.innerHTML = isUrgent ? '<span>⚠️</span>' : '<span>🔥</span>';

    if (banner) {
      banner.classList.toggle('urgent', isUrgent);
      banner.classList.remove('hidden');
    }
  }

  function dismissReminderBanner() {
    const banner = document.getElementById('inAppReminderBanner');
    if (banner) banner.classList.add('hidden');
  }

  // --------------------------------------------------------------------------
  // QA SIMULATION TOOLS
  // --------------------------------------------------------------------------
  function devSimulateUpload() {
    openCameraModal();
    loadSampleOutfitLook();
  }

  function devSimulateTwoHoursLeft() {
    const engine = getStreakEngine();
    if (!engine) return;
    engine.state.deadline = Date.now() + (1 * 3600 * 1000 + 59 * 60 * 1000);
    engine.state.urgentReminderSent = false;
    engine.state.uploadedToday = false;
    engine.state.isStreakBroken = false;
    engine.save();
    updateStreakUI();
    showToast('⏱️ Simulated: Exactly 1h 59m remaining (2-hour warning triggered)');
  }

  function devSimulateStreakBreak() {
    const engine = getStreakEngine();
    if (!engine) return;
    if (engine.state.currentStreak > 0) {
      engine.state.savedPreviousStreak = engine.state.currentStreak;
    }
    engine.state.deadline = Date.now() - 1000;
    engine.state.uploadedToday = false;
    engine.state.isStreakBroken = true;
    engine.state.currentStreak = 0;
    engine.save();
    triggerFlameBlowoutAnimation();
    updateStreakUI();
    showToast('💥 Simulated deadline expiration: Streak broken!');
    setTimeout(() => showMissedStreakModal(), 600);
  }

  function devToggleRestoreToken() {
    const engine = getStreakEngine();
    if (!engine) return;
    const currentCycle = engine.getMonthlyRestoreCycleKey();
    if (engine.state.lastRestoredCycleKey === currentCycle) {
      engine.state.lastRestoredCycleKey = null;
      showToast('🔄 Restored Monthly Token: Now ELIGIBLE for 3rd date cycle!');
    } else {
      engine.state.lastRestoredCycleKey = currentCycle;
      showToast('🔒 Marked Monthly Token as USED for current cycle.');
    }
    engine.save();
    updateStreakUI();
  }

  function devResetStreak() {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STREAK_STORAGE_KEY);
      localStorage.removeItem('woobi_outfit_streak_v2');
      localStorage.removeItem('woobi_outfit_memories_v1');
    }
    const engine = getStreakEngine();
    if (engine) {
      engine.state.currentStreak = 0;
      engine.state.bestStreak = 0;
      engine.state.savedPreviousStreak = 0;
      engine.state.isStreakBroken = false;
      engine.state.hasEarnedStreak = false;
      engine.state.uploadedToday = false;
      engine.state.lastUploadDateStr = null;
      engine.state.lastRestoredCycleKey = null;
      engine.memories = [];
      engine.save();
    }
    initStreakState();
    showToast('🗑️ Reset streak to fresh starter state (0 days, no lost streak).');
  }

  function resetTestData() {
    const engine = getStreakEngine();
    if (engine && typeof engine.resetTestData === 'function') {
      engine.resetTestData();
    }
    state.streak = getStreakStatusSafe(engine);
    updateStreakUI();
    renderStreakCalendar();
    showToast('🔥 Reset 136-day test data (June 21 – Today) with Level 5 fire!');
  }

  function toggleTestUserMode() {
    const engine = getStreakEngine();
    if (!engine) return;
    const isTest = typeof engine.isTestUser === 'function' ? engine.isTestUser() : false;
    if (isTest) {
      if (typeof engine.switchToRealUser === 'function') {
        engine.switchToRealUser('user_real');
      }
      showToast('Switched to Real User mode (Authentic streaks).');
    } else {
      if (typeof engine.loadTestUserStreak136 === 'function') {
        engine.loadTestUserStreak136();
      }
      showToast('Switched to Test User (136-day streak with Level 5 fire)!');
    }
    state.streak = getStreakStatusSafe(engine);
    updateStreakUI();
    renderStreakCalendar();
  }

  // Legacy compatibility helpers
  function triggerOutfitPhotoUpload() {
    openCameraModal();
  }

  function openPhotoConfirmModal(imgUrl) {
    capturedPhotoDataUrl = imgUrl;
    openCameraModal();
  }

  function closePhotoConfirmModal() {
    closeCameraModal();
  }

  function confirmOutfitPhotoUpload() {
    confirmCapturedOutfit();
  }

  // =========================================================================
  // 9B. CLOTHING CAPTURE SYSTEM (SHIRT, PANT, SHOE SILHOUETTES & REVIEW)
  // =========================================================================
  let fallbackClothingState = null;
  let clothingCameraStream = null;
  let currentClothingPhotoDataUrl = null;
  let clothingCameraFacingMode = 'environment';
  let activeLightboxItem = null;
  let clothingCurrentSide = 'front'; // 'front' | 'back'
  let lastConfirmedCaptureId = null;
  let capturedGarmentDraft = {
    front: null,
    back: null,
    hdColor: null
  };

  let clothingFoldAssistTimer = null;
  let clothingFoldScratchCanvas = null;

  function startClothingFoldAssistant() {
    stopClothingFoldAssistant();
    if (!clothingFoldScratchCanvas && typeof document !== 'undefined') {
      clothingFoldScratchCanvas = document.createElement('canvas');
      clothingFoldScratchCanvas.width = 160;
      clothingFoldScratchCanvas.height = 120;
    }

    clothingFoldAssistTimer = setInterval(() => {
      checkViewfinderFoldAndAlignment();
    }, 250);
  }

  function stopClothingFoldAssistant() {
    if (clothingFoldAssistTimer) {
      clearInterval(clothingFoldAssistTimer);
      clothingFoldAssistTimer = null;
    }
  }

  function checkViewfinderFoldAndAlignment() {
    const videoEl = document.getElementById('clothingCameraVideo');
    const pill = document.getElementById('clothingFoldAssistPill');
    const msgEl = document.getElementById('clothingFoldAssistMsg');
    const scoreEl = document.getElementById('clothingFoldAssistScore');
    const iconEl = document.getElementById('clothingFoldAssistIcon');
    if (!videoEl || videoEl.classList.contains('hidden') || !videoEl.videoWidth || !pill) return;

    try {
      const sCtx = clothingFoldScratchCanvas.getContext('2d', { willReadFrequently: true });
      sCtx.drawImage(videoEl, 0, 0, 160, 120);
      const imgData = sCtx.getImageData(0, 0, 160, 120);

      let analysis = null;
      if (typeof window !== 'undefined' && window.WoobiCore && window.WoobiCore.segmentation && typeof window.WoobiCore.segmentation.detectGarmentCreasesAndAlignment === 'function') {
        analysis = window.WoobiCore.segmentation.detectGarmentCreasesAndAlignment(imgData);
      }

      if (analysis) {
        if (msgEl) msgEl.textContent = analysis.feedback;
        if (scoreEl) scoreEl.textContent = `${analysis.flatnessScore}% Flat`;
        if (iconEl) {
          iconEl.textContent = analysis.isFlat ? '✨' : (analysis.status === 'align' || analysis.status === 'rotate' ? '↔️' : '⚠️');
        }

        pill.classList.toggle('flat-perfect', analysis.isFlat);
        pill.classList.toggle('creases-detected', !analysis.isFlat);

        const engine = getClothingCaptureEngine();
        const activeCat = engine.getActiveCategory();
        const silSvg = document.getElementById(activeCat === 'pant' ? 'silhouettePant' : (activeCat === 'shoe' ? 'silhouetteShoe' : 'silhouetteShirt'));
        if (silSvg) {
          silSvg.classList.toggle('aligned', analysis.isFlat && analysis.centered);
        }
      }
    } catch (e) {
      // ignore frame check errors
    }
  }

  function processGarmentImageOnDevice(sourceCanvas, options = {}) {
    if (typeof window !== 'undefined' && window.WoobiCore && window.WoobiCore.segmentation && typeof window.WoobiCore.segmentation.processCanvasGarment === 'function') {
      try {
        return window.WoobiCore.segmentation.processCanvasGarment(sourceCanvas, options);
      } catch (err) {
        console.warn('WoobiCore segmentation error, falling back:', err);
      }
    }

    // Direct fallback on-device background removal and HD color extraction
    const ctx = sourceCanvas.getContext('2d');
    const width = sourceCanvas.width;
    const height = sourceCanvas.height;
    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;
    const category = (options.category || 'shirt').toLowerCase();

    // Sample perimeter background from top and sides
    let rSum = 0, gSum = 0, bSum = 0, count = 0;
    const marginY = Math.max(2, Math.floor(height * 0.05));
    for (let x = 0; x < width; x += 4) {
      const topIdx = (0 * width + x) * 4;
      rSum += data[topIdx];
      gSum += data[topIdx + 1];
      bSum += data[topIdx + 2];
      count++;
    }
    for (let y = marginY; y < height - marginY; y += 4) {
      const leftIdx = (y * width + 0) * 4;
      const rightIdx = (y * width + width - 1) * 4;
      rSum += data[leftIdx] + data[rightIdx];
      gSum += data[leftIdx + 1] + data[rightIdx + 1];
      bSum += data[leftIdx + 2] + data[rightIdx + 2];
      count += 2;
    }
    const bgR = count ? rSum / count : 150;
    const bgG = count ? gSum / count : 140;
    const bgB = count ? bSum / count : 130;

    // Torso core sampling
    let torsoR = 40, torsoG = 45, torsoB = 55, torsoCount = 0;
    for (let y = Math.floor(height * 0.32); y < Math.floor(height * 0.55); y += 3) {
      for (let x = Math.floor(width * 0.35); x < Math.floor(width * 0.65); x += 3) {
        const px = (y * width + x) * 4;
        const dist = Math.hypot(data[px] - bgR, data[px + 1] - bgG, data[px + 2] - bgB);
        if (dist > 28) {
          torsoR += data[px]; torsoG += data[px + 1]; torsoB += data[px + 2];
          torsoCount++;
        }
      }
    }
    if (torsoCount > 0) {
      torsoR = Math.round(torsoR / torsoCount);
      torsoG = Math.round(torsoG / torsoCount);
      torsoB = Math.round(torsoB / torsoCount);
    }
    const torsoLum = 0.299 * torsoR + 0.587 * torsoG + 0.114 * torsoB;

    // Precision Dynamic Hemline & Waistband Separation
    let waistY = Math.floor(height * 0.76);
    if (category === 'shirt' || category === 'top') {
      let maxScore = -1, prevDist = 0;
      const scanStart = Math.floor(height * 0.45);
      const scanEnd = Math.floor(height * 0.85);
      const tX1 = Math.floor(width * 0.35);
      const tX2 = Math.floor(width * 0.65);
      const threshold = 34;

      for (let y = scanStart; y < scanEnd; y += 2) {
        let rowDistSum = 0, rowCount = 0;
        for (let x = tX1; x < tX2; x += 4) {
          const px = (y * width + x) * 4;
          rowDistSum += Math.hypot(data[px] - torsoR, data[px + 1] - torsoG, data[px + 2] - torsoB);
          rowCount++;
        }
        if (rowCount > 0) {
          const avgDist = rowDistSum / rowCount;
          const grad = Math.max(0, avgDist - prevDist);
          if (avgDist > threshold) {
            const score = grad * 1.5 + (avgDist - threshold);
            if (score > maxScore) {
              maxScore = score;
              waistY = y;
            }
            if (avgDist > threshold * 1.8 && grad > 8) {
              waistY = y;
              break;
            }
          }
          prevDist = avgDist;
        }
      }
    }

    // Process mask & transparency
    const outCanvas = document.createElement('canvas');
    outCanvas.width = width;
    outCanvas.height = height;
    const octx = outCanvas.getContext('2d');
    const outImgData = octx.createImageData(width, height);
    const outData = outImgData.data;

    let minX = width, minY = height, maxX = 0, maxY = 0;
    const torsoLeft = Math.floor(width * 0.26);
    const torsoRight = Math.floor(width * 0.74);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const r = data[idx], g = data[idx + 1], b = data[idx + 2];
        const dist = Math.hypot(r - bgR, g - bgG, b - bgB);

        // Digital skin chrominance test
        const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
        const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
        const isSkin = (cb >= 77 && cb <= 135 && cr >= 130 && cr <= 178 && r > g && g > b * 0.65);

        let keep = (dist > 28);
        // Exclude head & neck
        if (y < height * 0.26 && (isSkin || y < height * 0.18)) keep = false;
        // Exclude hands
        if (y > height * 0.62 && (x < torsoLeft || x > torsoRight) && isSkin) keep = false;
        // Exclude pants below waistline in central torso zone (preserves outer sleeves!)
        if ((category === 'shirt' || category === 'top') && y >= waistY && x >= torsoLeft && x <= torsoRight) keep = false;
        // Exclude shirt above waistband and shoes below ankles when category is pant
        if ((category === 'pant' || category === 'bottom') && (y < height * 0.35 || y > height * 0.88)) keep = false;

        outData[idx] = r;
        outData[idx + 1] = g;
        outData[idx + 2] = b;
        outData[idx + 3] = keep ? 255 : 0;

        if (keep) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    octx.putImageData(outImgData, 0, 0);

    const toHex = (n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
    const hex = `#${toHex(torsoR)}${toHex(torsoG)}${toHex(torsoB)}`.toUpperCase();
    const intHex = parseInt(hex.slice(1), 16);

    // Extract fabric pattern swatch from center torso
    let patternSwatch = null;
    const cropW = Math.max(1, maxX - minX + 1);
    const cropH = Math.max(1, maxY - minY + 1);
    const swatchW = Math.max(32, Math.floor(cropW * 0.40));
    const swatchH = Math.max(32, Math.floor(cropH * 0.35));
    const swatchX = Math.floor(minX + (cropW - swatchW) / 2);
    const swatchY = Math.floor(minY + cropH * 0.28);
    const swatchCanvas = document.createElement('canvas');
    swatchCanvas.width = 512;
    swatchCanvas.height = 512;
    const sctx = swatchCanvas.getContext('2d');
    try {
      sctx.drawImage(sourceCanvas, swatchX, swatchY, swatchW, swatchH, 0, 0, 512, 512);
      patternSwatch = swatchCanvas.toDataURL('image/png');
    } catch (_) {}

    return {
      canvas: outCanvas,
      dataUrl: outCanvas.toDataURL('image/png'),
      patternSwatch,
      hdColor: { hex, intHex, rgb: { r: torsoR, g: torsoG, b: torsoB } }
    };
  }

  function setClothingCaptureSide(side) {
    const nextSide = (side === 'back' ? 'back' : 'front');
    if (nextSide === 'back' && clothingCurrentSide === 'front' && currentClothingPhotoDataUrl && !capturedGarmentDraft.front) {
      capturedGarmentDraft.front = currentClothingPhotoDataUrl;
    }
    clothingCurrentSide = nextSide;
    const frontBtn = document.getElementById('clothingSideFrontBtn');
    const backBtn = document.getElementById('clothingSideBackBtn');
    if (frontBtn) frontBtn.classList.toggle('active', clothingCurrentSide === 'front');
    if (backBtn) backBtn.classList.toggle('active', clothingCurrentSide === 'back');

    const guideText = document.getElementById('clothingGuideText');
    const engine = getClothingCaptureEngine();
    const activeCat = engine.getActiveCategory();
    if (guideText) {
      if (clothingCurrentSide === 'back') {
        guideText.textContent = `✦ Lay garment flat: Capture the BACK side of your ${activeCat}`;
      } else {
        guideText.textContent = `✦ Lay garment flat: Capture the FRONT side of your ${activeCat}`;
      }
    }
  }

  function proceedToBackSideCapture() {
    if (!capturedGarmentDraft.front && currentClothingPhotoDataUrl) {
      capturedGarmentDraft.front = currentClothingPhotoDataUrl;
    }
    const frontDone = document.getElementById('clothingSideFrontDone');
    if (frontDone) frontDone.classList.remove('hidden');

    setClothingCaptureSide('back');
    showToast('✦ Front captured! Now flip the garment and capture the BACK side.');

    currentClothingPhotoDataUrl = null;
    const videoEl = document.getElementById('clothingCameraVideo');
    const previewImg = document.getElementById('clothingCapturedPreview');
    const silFrame = document.getElementById('clothingSilhouetteFrame');
    const liveControls = document.getElementById('clothingCameraLiveControls');
    const reviewControls = document.getElementById('clothingCameraReviewControls');
    const scanQualityChip = document.getElementById('clothingScanQualityChip');
    if (scanQualityChip) scanQualityChip.classList.add('hidden');

    if (previewImg) previewImg.classList.add('hidden');
    if (silFrame) silFrame.classList.remove('hidden');
    if (liveControls) liveControls.classList.remove('hidden');
    if (reviewControls) reviewControls.classList.add('hidden');
    if (videoEl && clothingCameraStream) {
      videoEl.classList.remove('hidden');
      startClothingFoldAssistant();
    }
  }

  function getClothingCaptureEngine() {
    if (typeof window !== 'undefined' && window.WoobiCore && window.WoobiCore.clothingCapture) {
      return window.WoobiCore.clothingCapture;
    }
    if (!fallbackClothingState) {
      fallbackClothingState = {
        captured: { shirt: [], pant: [], shoe: [] },
        activeCategory: 'shirt',
        limits: { shirt: 7, pant: 7, shoe: 2 },
        setActiveCategory(c) { this.activeCategory = (c || 'shirt').toLowerCase(); return this.activeCategory; },
        getActiveCategory() { return this.activeCategory; },
        canAdd(c = this.activeCategory) {
          const cat = (c || 'shirt').toLowerCase();
          return (this.captured[cat] || []).length < (this.limits[cat] || 0);
        },
        getRemainingSlots(c = this.activeCategory) {
          const cat = (c || 'shirt').toLowerCase();
          return Math.max(0, (this.limits[cat] || 0) - (this.captured[cat] || []).length);
        },
        getSlotSummary() {
          const s = this.captured.shirt.length, p = this.captured.pant.length, sh = this.captured.shoe.length;
          return {
            shirt: { count: s, max: 7, remaining: Math.max(0, 7 - s), isFull: s >= 7 },
            pant: { count: p, max: 7, remaining: Math.max(0, 7 - p), isFull: p >= 7 },
            shoe: { count: sh, max: 2, remaining: Math.max(0, 2 - sh), isFull: sh >= 2 },
            total: { count: s + p + sh, max: 16, remaining: Math.max(0, 16 - (s + p + sh)), isFull: (s + p + sh) >= 16 },
            activeCategory: this.activeCategory
          };
        },
        addConfirmedPhoto(cat, photo, meta = {}) {
          const c = (cat || this.activeCategory).toLowerCase();
          const limit = this.limits[c] || 7;
          if ((this.captured[c] || []).length >= limit) {
            return { success: false, error: `Maximum limit of ${limit} reached for ${c}` };
          }
          const item = {
            id: `capture_${c}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            category: c,
            internalCategory: c === 'shirt' ? 'Tops' : (c === 'pant' ? 'Bottoms' : 'Shoes'),
            name: meta.name || `${c.charAt(0).toUpperCase() + c.slice(1)} #${(this.captured[c] || []).length + 1}`,
            photo,
            photoFront: meta.photoFront || photo,
            photoBack: meta.photoBack || null,
            hdColor: meta.hdColor || null,
            color: meta.color || (meta.hdColor && meta.hdColor.intHex !== undefined ? meta.hdColor.intHex : null),
            aiAttributes: meta.aiAttributes || null,
            timestamp: Date.now(),
            condition: 'clean',
            fit: 'perfect'
          };
          this.captured[c].push(item);
          return { success: true, item, summary: this.getSlotSummary() };
        },
        removePhoto(cat, id) {
          const c = (cat || '').toLowerCase();
          const list = this.captured[c] || [];
          const idx = list.findIndex(i => i.id === id);
          if (idx !== -1) {
            const [removed] = list.splice(idx, 1);
            return { success: true, removedItem: removed, freedSlot: true, summary: this.getSlotSummary() };
          }
          return { success: false, error: 'Item not found' };
        },
        getPhotos(c) {
          const cat = (c || '').toLowerCase();
          return cat ? [...(this.captured[cat] || [])] : {
            shirt: [...this.captured.shirt],
            pant: [...this.captured.pant],
            shoe: [...this.captured.shoe]
          };
        },
        getAllPhotos() {
          return [...this.captured.shirt, ...this.captured.pant, ...this.captured.shoe];
        },
        getTotalCount() {
          return this.captured.shirt.length + this.captured.pant.length + this.captured.shoe.length;
        },
        clearAll() {
          this.captured = { shirt: [], pant: [], shoe: [] };
        },
        exportToWardrobeItems() {
          return this.getAllPhotos().map((item, idx) => ({
            id: `wardrobe_item_${Date.now()}_${idx}_${item.id}`,
            name: item.name,
            category: item.internalCategory,
            subCategory: item.category.charAt(0).toUpperCase() + item.category.slice(1),
            photo: item.photoFront || item.photo,
            photoFront: item.photoFront || item.photo,
            photoBack: item.photoBack || null,
            hdColor: item.hdColor || null,
            color: item.color || (item.hdColor && item.hdColor.intHex !== undefined ? item.hdColor.intHex : null),
            condition: 'clean',
            fit: 'perfect',
            capturedVia: 'clothing_silhouette_capture',
            dateAdded: new Date(item.timestamp || Date.now()).toISOString()
          }));
        }
      };
    }
    return fallbackClothingState;
  }

  function openClothingCaptureMenu() {
    const modal = document.getElementById('clothingCaptureMenuModal');
    if (!modal) return;

    const engine = getClothingCaptureEngine();
    const summary = engine.getSlotSummary();

    const sBadge = document.getElementById('menuShirtSlots');
    const pBadge = document.getElementById('menuPantSlots');
    const shBadge = document.getElementById('menuShoeSlots');
    const reviewBtn = document.getElementById('menuReviewBtn');
    const reviewBtnText = document.getElementById('menuReviewBtnText');

    if (sBadge) {
      sBadge.textContent = `${summary.shirt.count} / ${summary.shirt.max}`;
      sBadge.classList.toggle('full', summary.shirt.isFull);
    }
    if (pBadge) {
      pBadge.textContent = `${summary.pant.count} / ${summary.pant.max}`;
      pBadge.classList.toggle('full', summary.pant.isFull);
    }
    if (shBadge) {
      shBadge.textContent = `${summary.shoe.count} / ${summary.shoe.max}`;
      shBadge.classList.toggle('full', summary.shoe.isFull);
    }

    if (reviewBtn && reviewBtnText) {
      reviewBtnText.textContent = `Review Captured (${summary.total.count} / 16)`;
      reviewBtn.disabled = summary.total.count === 0;
    }

    modal.classList.remove('hidden');
  }

  function closeClothingCaptureMenu() {
    const modal = document.getElementById('clothingCaptureMenuModal');
    if (modal) modal.classList.add('hidden');
  }

  async function openClothingCamera(category = 'shirt') {
    closeClothingCaptureMenu();
    closeClothingReview();
    warmUpGarmentAi(); // load the on-device models while the user frames the garment

    const modal = document.getElementById('clothingCaptureCameraModal');
    if (!modal) return;

    const engine = getClothingCaptureEngine();
    engine.setActiveCategory(category);

    modal.classList.remove('hidden');
    switchClothingCategory(category);

    const videoEl = document.getElementById('clothingCameraVideo');
    const fallbackCard = document.getElementById('clothingCameraFallback');

    // Initialize media stream with facing mode
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        if (clothingCameraStream) {
          clothingCameraStream.getTracks().forEach(t => t.stop());
          clothingCameraStream = null;
        }

        clothingCameraStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: clothingCameraFacingMode,
            width: { ideal: 1080 },
            height: { ideal: 1440 }
          }
        });

        if (videoEl) {
          videoEl.srcObject = clothingCameraStream;
          videoEl.classList.remove('hidden');
          videoEl.play();
          startClothingFoldAssistant();
        }
        if (fallbackCard) fallbackCard.classList.add('hidden');
      } catch (err) {
        console.warn('Clothing camera inaccessible, showing fallback controls:', err.message);
        stopClothingFoldAssistant();
        if (videoEl) videoEl.classList.add('hidden');
        if (fallbackCard) fallbackCard.classList.remove('hidden');
      }
    } else {
      stopClothingFoldAssistant();
      if (videoEl) videoEl.classList.add('hidden');
      if (fallbackCard) fallbackCard.classList.remove('hidden');
    }
  }

  function closeClothingCamera() {
    stopClothingFoldAssistant();
    const modal = document.getElementById('clothingCaptureCameraModal');
    if (modal) modal.classList.add('hidden');

    if (clothingCameraStream) {
      clothingCameraStream.getTracks().forEach(track => track.stop());
      clothingCameraStream = null;
    }

    currentClothingPhotoDataUrl = null;
  }

  function switchClothingCategory(category) {
    const cat = (category || 'shirt').toLowerCase();
    const engine = getClothingCaptureEngine();
    engine.setActiveCategory(cat);

    // Update active tab buttons
    const tabs = {
      shirt: document.getElementById('camTabShirt'),
      pant: document.getElementById('camTabPant'),
      shoe: document.getElementById('camTabShoe')
    };

    Object.keys(tabs).forEach(k => {
      if (tabs[k]) tabs[k].classList.toggle('active', k === cat);
    });

    // Update Silhouettes
    const silShirt = document.getElementById('silhouetteShirt');
    const silPant = document.getElementById('silhouettePant');
    const silShoe = document.getElementById('silhouetteShoe');

    if (silShirt) silShirt.classList.toggle('hidden', cat !== 'shirt');
    if (silPant) silPant.classList.toggle('hidden', cat !== 'pant');
    if (silShoe) silShoe.classList.toggle('hidden', cat !== 'shoe');

    // Update Guidelines text
    const guideText = document.getElementById('clothingGuideText');
    if (guideText) {
      if (cat === 'shirt') {
        guideText.textContent = '👕 Lay shirt flat and align shoulders & torso inside the outline';
      } else if (cat === 'pant') {
        guideText.textContent = '👖 Lay pants flat and align waistband & legs inside the outline';
      } else {
        guideText.textContent = '👟 Place footwear pair side-by-side inside the outline';
      }
    }

    // Reset capture review state to live
    retakeClothingPhoto();

    // Update slot counters and badges
    updateClothingCameraBadges();
  }

  function updateClothingCameraBadges() {
    const engine = getClothingCaptureEngine();
    const summary = engine.getSlotSummary();
    const activeCat = summary.activeCategory;
    const catInfo = summary[activeCat] || summary.shirt;

    const bShirt = document.getElementById('camBadgeShirt');
    const bPant = document.getElementById('camBadgePant');
    const bShoe = document.getElementById('camBadgeShoe');
    const revBadge = document.getElementById('camReviewCountBadge');
    const slotPill = document.getElementById('clothingSlotStatusPill');
    const shutterBtn = document.getElementById('clothingShutterBtn');

    if (bShirt) bShirt.textContent = `${summary.shirt.count}/${summary.shirt.max}`;
    if (bPant) bPant.textContent = `${summary.pant.count}/${summary.pant.max}`;
    if (bShoe) bShoe.textContent = `${summary.shoe.count}/${summary.shoe.max}`;
    if (revBadge) revBadge.textContent = `${summary.total.count}`;

    const icon = activeCat === 'shirt' ? '👕' : (activeCat === 'pant' ? '👖' : '👟');
    const name = activeCat.charAt(0).toUpperCase() + activeCat.slice(1);

    if (slotPill) {
      if (catInfo.isFull) {
        slotPill.textContent = `${icon} ${name} Slots Full (${catInfo.count}/${catInfo.max}) • Tap Review`;
        slotPill.style.background = 'rgba(180, 40, 40, 0.75)';
      } else {
        slotPill.textContent = `${icon} ${name}: ${catInfo.count + 1} of ${catInfo.max} (${catInfo.remaining} remaining)`;
        slotPill.style.background = 'rgba(0, 0, 0, 0.65)';
      }
    }

    if (shutterBtn) {
      shutterBtn.disabled = catInfo.isFull;
    }
  }

  function updateClothingColorPaletteUI(hdColor) {
    const colorChip = document.getElementById('clothingHdColorChip');
    const swatchesWrap = document.getElementById('clothingPaletteSwatches');
    const colorText = document.getElementById('clothingHdColorText');
    if (!colorChip || !colorText || !hdColor) return;

    if (swatchesWrap) {
      swatchesWrap.innerHTML = '';
      const palette = (Array.isArray(hdColor.palette) && hdColor.palette.length > 0)
        ? hdColor.palette
        : [{ hex: hdColor.hex || '#243242' }];

      palette.forEach((item, idx) => {
        const circle = document.createElement('span');
        circle.className = 'clothing-hd-color-circle';
        circle.style.backgroundColor = item.hex;
        circle.title = `${item.role || 'Tone'} ${idx + 1}: ${item.hex} (${item.percent || 100}%)`;
        swatchesWrap.appendChild(circle);
      });
    }

    if (hdColor.isMultiColor && hdColor.secondary) {
      colorText.textContent = `Colors: ${hdColor.primary?.hex || hdColor.hex} • ${hdColor.secondary.hex}`;
    } else {
      colorText.textContent = `HD Color: ${hdColor.hex || '#243242'}`;
    }
    colorChip.classList.remove('hidden');
  }

  function captureClothingSnapshot() {
    const engine = getClothingCaptureEngine();
    const activeCat = engine.getActiveCategory();

    if (!engine.canAdd(activeCat)) {
      showToast(`⚠️ ${activeCat.toUpperCase()} is full. Review or remove a photo to take another.`);
      return;
    }

    const videoEl = document.getElementById('clothingCameraVideo');
    const canvas = document.getElementById('clothingCameraCanvas');
    const previewImg = document.getElementById('clothingCapturedPreview');
    const silFrame = document.getElementById('clothingSilhouetteFrame');
    const liveControls = document.getElementById('clothingCameraLiveControls');
    const reviewControls = document.getElementById('clothingCameraReviewControls');

    if (!videoEl || !canvas || videoEl.classList.contains('hidden') || !videoEl.videoWidth) {
      loadSampleClothingPhoto();
      return;
    }

    // Cap working capture buffer at 1024px max dimension for sharp HD atlas quality & fast segmentation
    const natW = videoEl.videoWidth;
    const natH = videoEl.videoHeight;
    const scale = Math.min(1, 1024 / Math.max(natW, natH));
    canvas.width = Math.max(1, Math.round(natW * scale));
    canvas.height = Math.max(1, Math.round(natH * scale));
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);

    // Run On-Device $0 Client-Side Background Removal & Exact HD Color Extraction
    let processed = null;
    try {
      processed = processGarmentImageOnDevice(canvas, { category: activeCat, side: clothingCurrentSide });
    } catch (err) {
      console.warn('Background removal fallback:', err);
    }

    const finalDataUrl = (processed && processed.dataUrl) ? processed.dataUrl : canvas.toDataURL('image/png');
    const hdColor = (processed && processed.hdColor) ? processed.hdColor : { hex: '#243242', intHex: 0x243242 };

    currentClothingPhotoDataUrl = finalDataUrl;
    if (clothingCurrentSide === 'front') {
      capturedGarmentDraft.front = finalDataUrl;
      capturedGarmentDraft.hdColor = hdColor;
      capturedGarmentDraft.patternSwatch = processed?.patternSwatch || null;
      capturedGarmentDraft.structuredGarment = processed?.structuredGarment || null;
      const frontDone = document.getElementById('clothingSideFrontDone');
      if (frontDone) frontDone.classList.remove('hidden');
    } else {
      capturedGarmentDraft.back = finalDataUrl;
      if (processed?.patternSwatch && !capturedGarmentDraft.patternSwatch) {
        capturedGarmentDraft.patternSwatch = processed.patternSwatch;
      }
      if (processed?.structuredGarment && !capturedGarmentDraft.structuredGarment) {
        capturedGarmentDraft.structuredGarment = processed.structuredGarment;
      }
      const backDone = document.getElementById('clothingSideBackDone');
      if (backDone) backDone.classList.remove('hidden');
    }

    // Display Exact HD Fabric Color & Palette Swatches
    updateClothingColorPaletteUI(hdColor);

    // Display Clean Cut & Fold Correction Status Badge
    const scanQualityBadge = document.getElementById('clothingScanQualityBadge');
    const scanQualityChip = document.getElementById('clothingScanQualityChip');
    if (scanQualityBadge && scanQualityChip) {
      const flatness = (processed && processed.creaseAnalysis) ? processed.creaseAnalysis.flatnessScore : 99;
      scanQualityBadge.textContent = `✨ Background Removed • ${flatness}% Flat & De-Creased`;
      scanQualityChip.classList.remove('hidden');
    }

    // Toggle Back Side capture button
    const btnCaptureBack = document.getElementById('btnCaptureBackSide');
    if (btnCaptureBack) {
      if (clothingCurrentSide === 'front' && !capturedGarmentDraft.back) {
        btnCaptureBack.classList.remove('hidden');
      } else {
        btnCaptureBack.classList.add('hidden');
      }
    }

    stopClothingFoldAssistant();

    if (previewImg) {
      previewImg.src = currentClothingPhotoDataUrl;
      previewImg.classList.remove('hidden');
    }

    if (videoEl) videoEl.classList.add('hidden');
    if (silFrame) silFrame.classList.add('hidden');
    if (liveControls) liveControls.classList.add('hidden');
    if (reviewControls) reviewControls.classList.remove('hidden');

    runGarmentAiSuggestions(canvas, finalDataUrl);
  }

  function retakeClothingPhoto() {
    resetGarmentAiPanel();
    currentClothingPhotoDataUrl = null;
    if (clothingCurrentSide === 'front') {
      capturedGarmentDraft.front = null;
      const frontDone = document.getElementById('clothingSideFrontDone');
      if (frontDone) frontDone.classList.add('hidden');
    } else {
      capturedGarmentDraft.back = null;
      const backDone = document.getElementById('clothingSideBackDone');
      if (backDone) backDone.classList.add('hidden');
    }

    const videoEl = document.getElementById('clothingCameraVideo');
    const previewImg = document.getElementById('clothingCapturedPreview');
    const silFrame = document.getElementById('clothingSilhouetteFrame');
    const liveControls = document.getElementById('clothingCameraLiveControls');
    const reviewControls = document.getElementById('clothingCameraReviewControls');
    const colorChip = document.getElementById('clothingHdColorChip');
    const scanQualityChip = document.getElementById('clothingScanQualityChip');

    if (scanQualityChip) scanQualityChip.classList.add('hidden');
    if (colorChip) colorChip.classList.add('hidden');
    if (previewImg) previewImg.classList.add('hidden');
    if (silFrame) silFrame.classList.remove('hidden');
    if (liveControls) liveControls.classList.remove('hidden');
    if (reviewControls) reviewControls.classList.add('hidden');

    if (videoEl && clothingCameraStream) {
      videoEl.classList.remove('hidden');
      startClothingFoldAssistant();
    }
  }

  function syncCapturedItemToWardrobe(captureItem, engineCategory) {
    if (!captureItem) return null;
    const catMap = { shirt: 'Tops', pant: 'Bottoms', shoe: 'Shoes' };
    const subMap = { shirt: 'Shirt', pant: 'Pant', shoe: 'Shoe' };
    const norm = (engineCategory || captureItem.category || 'shirt').toLowerCase();
    const primaryPhoto = captureItem.photoFront || captureItem.photo;
    const wardrobeId = `wardrobe_item_${captureItem.id}`;

    const sg = captureItem.structuredGarment || captureItem.structured || null;
    const subName = sg?.subcategory ? sg.subcategory.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : (subMap[norm] || 'Cloth');

    const record = {
      id: wardrobeId,
      captureItemId: captureItem.id,
      name: captureItem.name || subName,
      category: captureItem.internalCategory || catMap[norm] || 'Tops',
      subCategory: subName,
      photo: primaryPhoto,
      photoFront: primaryPhoto,
      photoBack: captureItem.photoBack || null,
      patternSwatch: captureItem.patternSwatch || null,
      pattern: (captureItem.aiAttributes && captureItem.aiAttributes.pattern && captureItem.aiAttributes.pattern !== 'unknown')
        ? captureItem.aiAttributes.pattern : (sg?.pattern || 'solid'),
      aiAttributes: captureItem.aiAttributes || null,
      sleeveType: sg?.sleeve_type || null,
      collarType: sg?.collar_type || null,
      structuredGarment: sg || null,
      dualSide: !!(captureItem.photoBack),
      hdColor: captureItem.hdColor || null,
      color: captureItem.color || (captureItem.hdColor && captureItem.hdColor.intHex !== undefined ? captureItem.hdColor.intHex : null),
      isUserUploaded: true,
      condition: captureItem.condition || 'clean',
      fit: sg?.fit || captureItem.fit || 'perfect',
      capturedVia: 'clothing_silhouette_capture',
      dateAdded: new Date(captureItem.timestamp || Date.now()).toISOString()
    };

    const existingIdx = WARDROBE_ITEMS.findIndex(i => i.id === wardrobeId || i.captureItemId === captureItem.id);
    if (existingIdx !== -1) {
      WARDROBE_ITEMS[existingIdx] = Object.assign({}, WARDROBE_ITEMS[existingIdx], record);
    } else {
      WARDROBE_ITEMS.unshift(record);
    }

    if (!Array.isArray(state.wardrobe)) state.wardrobe = [];
    const stateIdx = state.wardrobe.findIndex(i => i.id === wardrobeId || i.captureItemId === captureItem.id);
    if (stateIdx !== -1) {
      state.wardrobe[stateIdx] = Object.assign({}, state.wardrobe[stateIdx], record);
    } else {
      state.wardrobe.unshift(record);
    }

    try {
      const existing = JSON.parse(localStorage.getItem('woobi_captured_wardrobe_v1') || '[]');
      const filtered = existing.filter(i => i.id !== wardrobeId && i.captureItemId !== captureItem.id);
      localStorage.setItem('woobi_captured_wardrobe_v1', JSON.stringify([record, ...filtered]));
    } catch (err) {
      console.warn('Could not persist to localStorage:', err);
    }

    _wardrobeGridDirty = true;
    renderWardrobeGrid();
    updateWardrobeCounts();
    updateStylistWardrobeStats();
    renderSerenGarments();
    return record;
  }

  function confirmClothingPhoto() {
    const engine = getClothingCaptureEngine();
    const activeCat = engine.getActiveCategory();

    // 1-CLOTH FRONT & BACK CONSOLIDATION:
    // If user is on Back Side (or previously confirmed Front in this session),
    // link the Back photo to the SAME garment record rather than creating a duplicate!
    if (clothingCurrentSide === 'back') {
      const backOnlyPhoto = capturedGarmentDraft.back || currentClothingPhotoDataUrl;
      const list = engine.getPhotos(activeCat);
      const targetGarment = (lastConfirmedCaptureId ? list.find(i => i.id === lastConfirmedCaptureId) : (list.length > 0 ? list[list.length - 1] : null));

      if (backOnlyPhoto && targetGarment) {
        targetGarment.photoBack = backOnlyPhoto;
        targetGarment.dualSide = true;
        if (capturedGarmentDraft.patternSwatch) {
          targetGarment.patternSwatch = capturedGarmentDraft.patternSwatch;
        }
        syncCapturedItemToWardrobe(targetGarment, activeCat);
        showToast(`✓ Back side linked to ${targetGarment.name} (1 cloth, Front & Back)! ✨`);
        capturedGarmentDraft = { front: null, back: null, hdColor: null, patternSwatch: null };
        lastConfirmedCaptureId = null;
        setClothingCaptureSide('front');
        const frontDone = document.getElementById('clothingSideFrontDone');
        const backDone = document.getElementById('clothingSideBackDone');
        if (frontDone) frontDone.classList.add('hidden');
        if (backDone) backDone.classList.add('hidden');
        retakeClothingPhoto();
        updateClothingCameraBadges();
        return;
      }

      // If user captured Front into draft and is now confirming while on Back side,
      // store the current back photo into draft so both front and back save as 1 cloth!
      if (capturedGarmentDraft.front && backOnlyPhoto) {
        capturedGarmentDraft.back = backOnlyPhoto;
      }
    }

    const frontPhoto = capturedGarmentDraft.front || currentClothingPhotoDataUrl;
    if (!frontPhoto) {
      showToast('⚠️ No photo captured to confirm');
      return;
    }

    const backPhoto = capturedGarmentDraft.back || (clothingCurrentSide === 'back' ? currentClothingPhotoDataUrl : null);
    const hdColor = capturedGarmentDraft.hdColor || null;
    const patternSwatch = capturedGarmentDraft.patternSwatch || null;

    const aiAttributes = takeGarmentAiMetadata();
    const res = engine.addConfirmedPhoto(activeCat, frontPhoto, {
      photoFront: frontPhoto,
      photoBack: backPhoto,
      patternSwatch: patternSwatch,
      ...(aiAttributes ? { aiAttributes } : {}),
      structuredGarment: capturedGarmentDraft.structuredGarment || null,
      hdColor: hdColor,
      color: hdColor?.intHex || (hdColor?.hex ? parseInt(hdColor.hex.slice(1), 16) : null)
    });

    if (!res.success) {
      showToast(`⚠️ ${res.error}`);
      return;
    }

    lastConfirmedCaptureId = res.item ? res.item.id : null;
    syncCapturedItemToWardrobe(res.item, activeCat);

    const summary = engine.getSlotSummary();
    const catName = activeCat.charAt(0).toUpperCase() + activeCat.slice(1);
    const catCount = summary[activeCat].count;
    const catMax = summary[activeCat].max;

    const dualSideMsg = backPhoto ? ' (Front & Back Saved as 1 Cloth)' : ' (Added to Wardrobe)';
    showToast(`✓ Confirmed ${catName} #${catCount}${dualSideMsg} ✨`);

    // Reset draft and viewfinder for next garment
    capturedGarmentDraft = { front: null, back: null, hdColor: null, patternSwatch: null };
    setClothingCaptureSide('front');
    const frontDone = document.getElementById('clothingSideFrontDone');
    const backDone = document.getElementById('clothingSideBackDone');
    if (frontDone) frontDone.classList.add('hidden');
    if (backDone) backDone.classList.add('hidden');

    retakeClothingPhoto();
    updateClothingCameraBadges();

    // If active category reached maximum, suggest next step
    if (summary[activeCat].isFull) {
      if (summary.total.isFull) {
        showToast('🎉 All 16 wardrobe slots filled! Opening review...');
        setTimeout(() => openClothingReview(), 600);
      } else {
        let nextCat = null;
        if (!summary.shirt.isFull) nextCat = 'shirt';
        else if (!summary.pant.isFull) nextCat = 'pant';
        else if (!summary.shoe.isFull) nextCat = 'shoe';

        if (nextCat) {
          showToast(`✓ ${catName} slots complete (${catMax}/${catMax}). Switched to ${nextCat.toUpperCase()} guide!`);
          switchClothingCategory(nextCat);
        } else {
          openClothingReview();
        }
      }
    }
  }

  function flipClothingCamera() {
    clothingCameraFacingMode = (clothingCameraFacingMode === 'environment' ? 'user' : 'environment');
    const engine = getClothingCaptureEngine();
    openClothingCamera(engine.getActiveCategory());
  }

  function triggerClothingFileInput() {
    const input = document.getElementById('clothingFileInput');
    if (input) input.click();
  }

  // ===========================================================================================
  // ON-DEVICE GARMENT AI SUGGESTIONS (MediaPipe in the page; photos never leave the device)
  // Suggests type, colours and pattern after a garment photo is taken or picked, and offers an
  // AI cutout. Everything stays editable; nothing is applied without the user seeing it.
  // ===========================================================================================
  const GARMENT_AI_TYPES = ['top', 'knitwear', 'outerwear', 'suit', 'dress', 'trousers', 'skirt', 'footwear',
    'hosiery', 'swimwear', 'sleepwear', 'underwear', 'headwear', 'accessory', 'bag', 'jewellery', 'apron', 'textile'];
  const GARMENT_AI_SLOT = { top: 'shirt', knitwear: 'shirt', outerwear: 'shirt', suit: 'shirt', dress: 'shirt',
    swimwear: 'shirt', sleepwear: 'shirt', underwear: 'shirt', apron: 'shirt', textile: 'shirt',
    trousers: 'pant', skirt: 'pant', footwear: 'shoe', hosiery: 'shoe' };
  const GARMENT_AI_PATTERNS = ['solid', 'striped', 'checked', 'patterned', 'unknown'];
  const GARMENT_AI_COLOURS = ['black', 'charcoal', 'grey', 'silver', 'white', 'cream', 'beige', 'khaki', 'brown', 'tan',
    'camel', 'red', 'burgundy', 'maroon', 'coral', 'pink', 'hot pink', 'orange', 'mustard', 'yellow', 'olive', 'green',
    'mint', 'teal', 'turquoise', 'sky blue', 'blue', 'navy', 'denim', 'purple', 'lavender'];
  let garmentAiState = { requestId: 0, result: null, edits: null, photos: null, bgMode: 'auto' };

  function isGarmentAiEnabled() {
    const flags = (typeof window !== 'undefined' && window.WOOBI_FEATURES) || {};
    return flags.onDeviceGarmentAI !== false && typeof window !== 'undefined' && !!window.WoobiOnDeviceAI;
  }

  function warmUpGarmentAi() {
    if (isGarmentAiEnabled()) window.WoobiOnDeviceAI.warmUp().catch(err => console.warn('On-device AI warm-up failed:', err));
  }

  function resetGarmentAiPanel() {
    garmentAiState = { requestId: garmentAiState.requestId + 1, result: null, edits: null, photos: null, bgMode: 'auto' };
    const panel = document.getElementById('garmentAiPanel');
    if (panel) { panel.classList.add('hidden'); panel.innerHTML = ''; }
  }

  /** Run after the existing on-device processing; `rawCanvas` is the unprocessed photo. */
  function runGarmentAiSuggestions(rawCanvas, processedDataUrl) {
    if (!isGarmentAiEnabled() || clothingCurrentSide !== 'front') return;
    const panel = document.getElementById('garmentAiPanel');
    if (!panel) return;
    // copy now: the capture canvas is reused for the next shot
    const copy = document.createElement('canvas');
    copy.width = rawCanvas.width;
    copy.height = rawCanvas.height;
    copy.getContext('2d').drawImage(rawCanvas, 0, 0);
    const requestId = ++garmentAiState.requestId;
    garmentAiState.result = null;
    garmentAiState.photos = { auto: processedDataUrl, none: copy.toDataURL('image/jpeg', 0.92), ai: null };
    garmentAiState.bgMode = 'auto';
    panel.innerHTML = '<div class="garment-ai-head"><span>✨ AI suggestions</span><span class="garment-ai-status">Analysing on this device…</span></div>';
    panel.classList.remove('hidden');
    window.WoobiOnDeviceAI.analyze(copy, { withCutout: true }).then((result) => {
      if (requestId !== garmentAiState.requestId) return; // a newer photo replaced this one
      garmentAiState.result = result;
      garmentAiState.photos.ai = result.cutoutDataUrl || null;
      const top = result.suggestion;
      garmentAiState.edits = {
        type: top ? top.category : null,
        colours: (result.colours || []).slice(0, 3).map(c => ({ name: c.name, hex: c.hex })),
        pattern: result.pattern ? result.pattern.label : 'unknown',
        edited: false
      };
      renderGarmentAiPanel();
    }).catch((err) => {
      if (requestId !== garmentAiState.requestId) return;
      console.warn('On-device garment AI failed:', err);
      panel.innerHTML = '<div class="garment-ai-head"><span>✨ AI suggestions</span><span class="garment-ai-status">Unavailable on this device</span></div>';
    });
  }

  function renderGarmentAiPanel() {
    const panel = document.getElementById('garmentAiPanel');
    const r = garmentAiState.result, e = garmentAiState.edits;
    if (!panel || !r || !e) return;
    const esc = (s) => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    const label = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Unknown';
    const top = r.suggestion;
    const conf = top ? Math.round(top.confidence * 100) : 0;
    const activeCat = getClothingCaptureEngine().getActiveCategory();
    const slot = e.type ? GARMENT_AI_SLOT[e.type] : null;
    const slotNames = { shirt: 'Shirts', pant: 'Pants', shoe: 'Shoes' };
    const typeOptions = GARMENT_AI_TYPES.map(t => `<option value="${t}"${t === e.type ? ' selected' : ''}>${label(t)}</option>`).join('');
    const patternOptions = GARMENT_AI_PATTERNS.map(p => `<option value="${p}"${p === e.pattern ? ' selected' : ''}>${label(p)}</option>`).join('');
    const colourChips = e.colours.map((c, i) => `<span class="garment-ai-colour"><i style="background:${esc(c.hex || '#888')}"></i>${esc(label(c.name))}` +
      `<button type="button" onclick="app.removeGarmentAiColour(${i})" title="Remove colour" aria-label="Remove ${esc(c.name)}">×</button></span>`).join('');
    const addColour = `<select class="garment-ai-add-colour" onchange="app.addGarmentAiColour(this.value); this.value='';" aria-label="Add a colour">` +
      `<option value="">+ Colour</option>${GARMENT_AI_COLOURS.map(n => `<option value="${n}">${label(n)}</option>`).join('')}</select>`;
    const slotHint = (slot && slot !== activeCat)
      ? `<div class="garment-ai-slot">Looks like ${label(e.type)}, which goes in <b>${slotNames[slot]}</b>. <button type="button" onclick="app.applyGarmentAiSlot('${slot}')">Move to ${slotNames[slot]}</button></div>`
      : '';
    const bgBtn = (mode, text, disabled) => `<button type="button" class="${garmentAiState.bgMode === mode ? 'active' : ''}"${disabled ? ' disabled' : ''} onclick="app.setGarmentAiBackground('${mode}')">${text}</button>`;
    panel.innerHTML = `
      <div class="garment-ai-head"><span>✨ AI suggestions</span><span class="garment-ai-status">${top ? `${conf}% sure · on-device` : 'Not sure · on-device'}</span></div>
      <div class="garment-ai-row"><label for="garmentAiType">Type</label><select id="garmentAiType" onchange="app.editGarmentAi('type', this.value)">${e.type ? '' : '<option value="" selected>Choose…</option>'}${typeOptions}</select></div>
      ${slotHint}
      <div class="garment-ai-row"><label>Colours</label><div class="garment-ai-colours">${colourChips}${addColour}</div></div>
      <div class="garment-ai-row"><label for="garmentAiPattern">Pattern</label><select id="garmentAiPattern" onchange="app.editGarmentAi('pattern', this.value)">${patternOptions}</select></div>
      <div class="garment-ai-row"><label>Background</label><div class="garment-ai-bg">${bgBtn('auto', 'Standard', false)}${bgBtn('ai', 'AI cutout', !garmentAiState.photos?.ai)}${bgBtn('none', 'Original', false)}</div></div>`;
    panel.classList.remove('hidden');
  }

  function editGarmentAi(field, value) {
    if (!garmentAiState.edits) return;
    garmentAiState.edits[field] = value || null;
    garmentAiState.edits.edited = true;
    renderGarmentAiPanel();
  }

  function removeGarmentAiColour(index) {
    if (!garmentAiState.edits) return;
    garmentAiState.edits.colours.splice(index, 1);
    garmentAiState.edits.edited = true;
    renderGarmentAiPanel();
  }

  function addGarmentAiColour(name) {
    if (!name || !garmentAiState.edits) return;
    if (!garmentAiState.edits.colours.some(c => c.name === name)) garmentAiState.edits.colours.push({ name, hex: null });
    garmentAiState.edits.edited = true;
    renderGarmentAiPanel();
  }

  /** Move the pending photo to the suggested wardrobe slot without retaking it. */
  function applyGarmentAiSlot(slot) {
    const engine = getClothingCaptureEngine();
    if (!engine.canAdd(slot)) {
      showToast(`⚠️ ${slot.toUpperCase()} slots are full`);
      return;
    }
    engine.setActiveCategory(slot);
    ['shirt', 'pant', 'shoe'].forEach(k => {
      const tab = document.getElementById(`camTab${k.charAt(0).toUpperCase()}${k.slice(1)}`);
      if (tab) tab.classList.toggle('active', k === slot);
    });
    updateClothingCameraBadges();
    renderGarmentAiPanel();
    showToast(`✓ Will save to ${slot === 'pant' ? 'Pants' : slot === 'shoe' ? 'Shoes' : 'Shirts'}`);
  }

  function setGarmentAiBackground(mode) {
    const photos = garmentAiState.photos;
    if (!photos || !photos[mode]) return;
    garmentAiState.bgMode = mode;
    currentClothingPhotoDataUrl = photos[mode];
    capturedGarmentDraft.front = photos[mode];
    const previewImg = document.getElementById('clothingCapturedPreview');
    if (previewImg) previewImg.src = photos[mode];
    renderGarmentAiPanel();
  }

  /** Metadata stored with the confirmed garment (user-edited values win). */
  function takeGarmentAiMetadata() {
    const r = garmentAiState.result, e = garmentAiState.edits;
    if (!r || !e) return null;
    return {
      type: e.type, colours: e.colours.map(c => c.name), pattern: e.pattern, background: garmentAiState.bgMode,
      editedByUser: !!e.edited,
      suggested: { type: r.suggestion ? r.suggestion.category : null, confidence: r.suggestion ? r.suggestion.confidence : null,
        colours: (r.colours || []).slice(0, 3).map(c => c.name), pattern: r.pattern ? r.pattern.label : null },
      source: 'on-device', model: 'mediapipe_efficientnet_lite0+selfie_multiclass', at: new Date().toISOString()
    };
  }

  function handleClothingFileSelected(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const rawDataUrl = e.target.result;
      const img = new Image();
      img.onload = () => {
        // Preserve HD image up to 1024px max dimension for sharp 1024x1024 UV Atlas projection
        const natW = img.naturalWidth || img.width;
        const natH = img.naturalHeight || img.height;
        const scale = Math.min(1, 1024 / Math.max(natW, natH));
        const tempCanvas = document.createElement('canvas');
        tempCanvas.width = Math.max(1, Math.round(natW * scale));
        tempCanvas.height = Math.max(1, Math.round(natH * scale));
        const tempCtx = tempCanvas.getContext('2d');
        tempCtx.drawImage(img, 0, 0, tempCanvas.width, tempCanvas.height);

        let processed = null;
        const activeCat = getClothingCaptureEngine().getActiveCategory();
        try {
          processed = processGarmentImageOnDevice(tempCanvas, { category: activeCat, side: clothingCurrentSide });
        } catch (err) {
          console.warn('File background removal fallback:', err);
        }

        const finalDataUrl = (processed && processed.dataUrl) ? processed.dataUrl : tempCanvas.toDataURL('image/png');
        const hdColor = (processed && processed.hdColor) ? processed.hdColor : { hex: '#243242', intHex: 0x243242 };

        currentClothingPhotoDataUrl = finalDataUrl;
        if (clothingCurrentSide === 'front') {
          capturedGarmentDraft.front = finalDataUrl;
          capturedGarmentDraft.patternSwatch = processed?.patternSwatch || null;
          capturedGarmentDraft.structuredGarment = processed?.structuredGarment || null;
          capturedGarmentDraft.hdColor = hdColor;
          const frontDone = document.getElementById('clothingSideFrontDone');
          if (frontDone) frontDone.classList.remove('hidden');
        } else {
          capturedGarmentDraft.back = finalDataUrl;
          if (processed?.patternSwatch && !capturedGarmentDraft.patternSwatch) {
            capturedGarmentDraft.patternSwatch = processed.patternSwatch;
          }
          if (processed?.structuredGarment && !capturedGarmentDraft.structuredGarment) {
            capturedGarmentDraft.structuredGarment = processed.structuredGarment;
          }
          const backDone = document.getElementById('clothingSideBackDone');
          if (backDone) backDone.classList.remove('hidden');
        }

        // Display Exact HD Fabric Color & Palette Swatches
        updateClothingColorPaletteUI(hdColor);

        // Display Clean Cut & Fold Correction Status Badge
        stopClothingFoldAssistant();
        const scanQualityBadge = document.getElementById('clothingScanQualityBadge');
        const scanQualityChip = document.getElementById('clothingScanQualityChip');
        if (scanQualityBadge && scanQualityChip) {
          const flatness = (processed && processed.creaseAnalysis) ? processed.creaseAnalysis.flatnessScore : 99;
          scanQualityBadge.textContent = `✨ Background Removed • ${flatness}% Flat & De-Creased`;
          scanQualityChip.classList.remove('hidden');
        }

        const btnCaptureBack = document.getElementById('btnCaptureBackSide');
        if (btnCaptureBack) {
          if (clothingCurrentSide === 'front' && !capturedGarmentDraft.back) {
            btnCaptureBack.classList.remove('hidden');
          } else {
            btnCaptureBack.classList.add('hidden');
          }
        }

        const videoEl = document.getElementById('clothingCameraVideo');
        const previewImg = document.getElementById('clothingCapturedPreview');
        const silFrame = document.getElementById('clothingSilhouetteFrame');
        const liveControls = document.getElementById('clothingCameraLiveControls');
        const reviewControls = document.getElementById('clothingCameraReviewControls');
        const fallbackCard = document.getElementById('clothingCameraFallback');

        if (previewImg) {
          previewImg.src = currentClothingPhotoDataUrl;
          previewImg.classList.remove('hidden');
        }

        if (videoEl) videoEl.classList.add('hidden');
        if (fallbackCard) fallbackCard.classList.add('hidden');
        if (silFrame) silFrame.classList.add('hidden');
        if (liveControls) liveControls.classList.add('hidden');
        if (reviewControls) reviewControls.classList.remove('hidden');

        runGarmentAiSuggestions(tempCanvas, finalDataUrl);
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
    event.target.value = ''; // Reset input
  }

  function loadSampleClothingPhoto() {
    const engine = getClothingCaptureEngine();
    const activeCat = engine.getActiveCategory();

    const sampleMap = {
      shirt: 'assets/navy_shirt.jpg',
      pant: 'assets/beige_chinos.jpg',
      shoe: 'assets/white_sneakers.jpg'
    };

    currentClothingPhotoDataUrl = sampleMap[activeCat] || 'assets/navy_shirt.jpg';

    const videoEl = document.getElementById('clothingCameraVideo');
    const previewImg = document.getElementById('clothingCapturedPreview');
    const silFrame = document.getElementById('clothingSilhouetteFrame');
    const liveControls = document.getElementById('clothingCameraLiveControls');
    const reviewControls = document.getElementById('clothingCameraReviewControls');
    const fallbackCard = document.getElementById('clothingCameraFallback');

    stopClothingFoldAssistant();
    const scanQualityBadge = document.getElementById('clothingScanQualityBadge');
    const scanQualityChip = document.getElementById('clothingScanQualityChip');
    if (scanQualityBadge && scanQualityChip) {
      scanQualityBadge.textContent = '✨ Background Removed • 98% Flat & De-Creased';
      scanQualityChip.classList.remove('hidden');
    }

    if (previewImg) {
      previewImg.src = currentClothingPhotoDataUrl;
      previewImg.classList.remove('hidden');
    }

    if (videoEl) videoEl.classList.add('hidden');
    if (fallbackCard) fallbackCard.classList.add('hidden');
    if (silFrame) silFrame.classList.add('hidden');
    if (liveControls) liveControls.classList.add('hidden');
    if (reviewControls) reviewControls.classList.remove('hidden');

    if (isGarmentAiEnabled()) {
      const samplePath = currentClothingPhotoDataUrl;
      const sampleImg = new Image();
      sampleImg.onload = () => {
        if (currentClothingPhotoDataUrl !== samplePath) return;
        const c = document.createElement('canvas');
        const s = Math.min(1, 1024 / Math.max(sampleImg.naturalWidth, sampleImg.naturalHeight));
        c.width = Math.max(1, Math.round(sampleImg.naturalWidth * s));
        c.height = Math.max(1, Math.round(sampleImg.naturalHeight * s));
        c.getContext('2d').drawImage(sampleImg, 0, 0, c.width, c.height);
        runGarmentAiSuggestions(c, samplePath);
      };
      sampleImg.src = samplePath;
    }
  }

  function openClothingReview() {
    closeClothingCamera();
    closeClothingCaptureMenu();

    const modal = document.getElementById('clothingCaptureReviewModal');
    if (!modal) return;

    renderClothingReviewGrid();
    modal.classList.remove('hidden');
  }

  function closeClothingReview() {
    const modal = document.getElementById('clothingCaptureReviewModal');
    if (modal) modal.classList.add('hidden');
  }

  function renderClothingReviewGrid() {
    const engine = getClothingCaptureEngine();
    const summary = engine.getSlotSummary();

    const totalBadge = document.getElementById('reviewTotalBadge');
    if (totalBadge) totalBadge.textContent = `${summary.total.count} of 16 Selected`;

    const sPill = document.getElementById('reviewShirtCountPill');
    const pPill = document.getElementById('reviewPantCountPill');
    const shPill = document.getElementById('reviewShoeCountPill');

    if (sPill) sPill.textContent = `${summary.shirt.count} / ${summary.shirt.max}`;
    if (pPill) pPill.textContent = `${summary.pant.count} / ${summary.pant.max}`;
    if (shPill) shPill.textContent = `${summary.shoe.count} / ${summary.shoe.max}`;

    const tally = document.getElementById('reviewTallySummary');
    if (tally) {
      tally.textContent = `${summary.shirt.count} Shirts • ${summary.pant.count} Pants • ${summary.shoe.count} Shoes confirmed`;
    }

    const saveBtn = document.getElementById('btnSaveWardrobeSelection');
    if (saveBtn) {
      saveBtn.disabled = summary.total.count === 0;
      saveBtn.textContent = summary.total.count === 0
        ? 'Capture clothes to finish'
        : `Finish & Save ${summary.total.count} Clothes to Wardrobe ✨`;
    }

    // Render Shirts Grid
    renderCategoryGridSection('shirt', 'reviewShirtsGrid', summary.shirt.max);
    // Render Pants Grid
    renderCategoryGridSection('pant', 'reviewPantsGrid', summary.pant.max);
    // Render Shoes Grid
    renderCategoryGridSection('shoe', 'reviewShoesGrid', summary.shoe.max);
  }

  function renderCategoryGridSection(category, containerId, maxCount) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const engine = getClothingCaptureEngine();
    const items = engine.getPhotos(category);
    container.innerHTML = '';

    // Render Confirmed Items
    items.forEach((item, idx) => {
      const card = document.createElement('div');
      card.className = 'clothing-card-item';
      card.innerHTML = `
        <img src="${item.photo}" class="clothing-card-img" alt="${item.name}" onclick="app.openClothingLightbox('${item.photo}', '${item.name}', '${category}', '${item.id}')" />
        <button type="button" class="clothing-card-remove-btn" onclick="event.stopPropagation(); app.removeClothingPhoto('${category}', '${item.id}')" title="Remove this photo">✕</button>
        <div class="clothing-card-label">${item.name}</div>
      `;
      container.appendChild(card);
    });

    // Render Add/Retake Empty Slot Card if under capacity
    if (items.length < maxCount) {
      const emptyCard = document.createElement('div');
      emptyCard.className = 'clothing-empty-slot';
      const label = category === 'shirt' ? 'Shirt' : (category === 'pant' ? 'Pant' : 'Shoe');
      emptyCard.innerHTML = `
        <span class="clothing-empty-icon">+</span>
        <span class="clothing-empty-text">Add ${label}</span>
      `;
      emptyCard.onclick = () => openClothingCamera(category);
      container.appendChild(emptyCard);
    }
  }

  function removeClothingPhoto(category, photoId) {
    const engine = getClothingCaptureEngine();
    const res = engine.removePhoto(category, photoId);

    if (res.success) {
      showToast('🗑️ Photo removed. Slot freed!');
      renderClothingReviewGrid();
    }
  }

  function openClothingLightbox(photoUrl, title, category, photoId) {
    const modal = document.getElementById('clothingPreviewLightbox');
    const img = document.getElementById('lightboxImg');
    const titleEl = document.getElementById('lightboxTitle');
    const removeBtn = document.getElementById('lightboxRemoveBtn');

    if (!modal) return;

    activeLightboxItem = { category, photoId };
    if (img) img.src = photoUrl;
    if (titleEl) titleEl.textContent = title || 'Garment Preview';

    if (removeBtn) {
      removeBtn.onclick = () => {
        closeClothingLightbox();
        removeClothingPhoto(category, photoId);
      };
    }

    modal.classList.remove('hidden');
  }

  function closeClothingLightbox() {
    const modal = document.getElementById('clothingPreviewLightbox');
    if (modal) modal.classList.add('hidden');
    activeLightboxItem = null;
  }

  async function saveCapturedClothingToWardrobe() {
    _wardrobeGridDirty = true;
    const engine = getClothingCaptureEngine();
    const newItems = engine.exportToWardrobeItems();

    if (!newItems || newItems.length === 0) {
      showToast('⚠️ No captured clothes to save');
      return;
    }

    // 1. Prepend to in-memory WARDROBE_ITEMS
    newItems.forEach(item => {
      WARDROBE_ITEMS.unshift(item);
    });

    // 2. Prepend to state.wardrobe
    if (!Array.isArray(state.wardrobe)) state.wardrobe = [];
    newItems.forEach(item => {
      state.wardrobe.unshift(item);
    });

    // 3. Persist to localStorage for session durability
    try {
      const existing = JSON.parse(localStorage.getItem('woobi_captured_wardrobe_v1') || '[]');
      localStorage.setItem('woobi_captured_wardrobe_v1', JSON.stringify([...newItems, ...existing]));
    } catch (err) {
      console.warn('Could not persist to localStorage:', err);
    }

    // 4. Background sync with backend if session is present
    const authToken = typeof localStorage !== 'undefined' ? localStorage.getItem('woobi_auth_token') : null;
    if (authToken && typeof fetch !== 'undefined') {
      newItems.forEach(item => {
        fetch('/api/v1/wardrobe/items', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`
          },
          body: JSON.stringify({
            name: item.name,
            category: item.category,
            photo: item.photo,
            condition: item.condition,
            fit: item.fit
          })
        }).catch(err => console.warn('Background sync failed:', err.message));
      });
    }

    // 5. Refresh all consumer modules (AI Stylist, 3D Studio, Wardrobe Grid)
    renderWardrobeGrid();
    updateWardrobeCounts();
    updateStylistWardrobeStats();
    renderSerenGarments();

    showToast(`✓ Successfully added ${newItems.length} clothes to your wardrobe! ✨`);

    // 6. Clear session and close review
    engine.clearAll();
    closeClothingReview();

    // 7. Transition to Wardrobe screen to see new clothes
    goToScreen('wardrobe');
  }

  function loadPersistedCapturedWardrobe() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        let saved = JSON.parse(localStorage.getItem('woobi_captured_wardrobe_v1') || '[]');
        if (Array.isArray(saved) && saved.length > 0) {
          // Auto-merge legacy split front/back captures (e.g. Shirt #1 + Shirt #2 into 1 single cloth)
          const shirt1 = saved.find(i => (i.name === 'Shirt #1' || i.name === 'Shirt') && !i.photoBack);
          const shirt2 = saved.find(i => (i.name === 'Shirt #2'));
          if (shirt1 && shirt2 && shirt1.id !== shirt2.id) {
            shirt1.photoBack = shirt2.photoFront || shirt2.photo;
            shirt1.name = 'Navy Striped Shirt';
            saved = saved.filter(i => i.id !== shirt2.id);
            try { localStorage.setItem('woobi_captured_wardrobe_v1', JSON.stringify(saved)); } catch (_) {}
          }

          saved.forEach(item => {
            if (!WARDROBE_ITEMS.some(i => i.id === item.id)) {
              WARDROBE_ITEMS.unshift(item);
            }
          });
          if (!Array.isArray(state.wardrobe)) state.wardrobe = [];
          saved.forEach(item => {
            if (!state.wardrobe.some(i => i.id === item.id)) {
              state.wardrobe.unshift(item);
            }
          });
        }
      }
    } catch (err) {
      console.warn('Error loading persisted captured wardrobe:', err);
    }
  }


  // =========================================================================
  // 10. INTERACTIVE WEEKLY PLANNER & CALENDAR ENGINE
  // =========================================================================
  const PLANNER_STORAGE_KEY = 'woobi_weekly_calendar_v1';

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const PLANNER_SAMPLE_OUTFITS = [
    {
      id: 'look_easy_everyday',
      title: 'Easy everyday',
      occasion: 'College',
      tag: 'Casual',
      caption: 'A relaxed navy cotton shirt paired with beige chinos and white sneakers.',
      previewPhoto: 'assets/model_tryon_navy.jpg',
      items: [
        { name: 'Navy shirt', photo: 'assets/navy_shirt.jpg' },
        { name: 'Beige chinos', photo: 'assets/beige_chinos.jpg' },
        { name: 'White sneakers', photo: 'assets/white_sneakers.jpg' },
        { name: 'Leather watch', photo: 'assets/leather_watch.jpg' }
      ]
    },
    {
      id: 'look_office_ready',
      title: 'Office ready',
      occasion: 'Office',
      tag: 'Work',
      caption: 'Crisp breathable white linen tailored with beige chinos and tan loafers.',
      previewPhoto: 'assets/model_tryon_linen.jpg',
      items: [
        { name: 'White linen shirt', photo: 'assets/white_linen_shirt.jpg' },
        { name: 'Beige chinos', photo: 'assets/beige_chinos.jpg' },
        { name: 'Tan loafers', photo: 'assets/tan_loafers.jpg' },
        { name: 'Leather watch', photo: 'assets/leather_watch.jpg' }
      ]
    },
    {
      id: 'look_weekend_casual',
      title: 'Weekend casual',
      occasion: 'Weekend',
      tag: 'Weekend',
      caption: 'Lightweight breathable olive kurta with relaxed cream palazzo.',
      previewPhoto: 'assets/model_tryon_kurta.jpg',
      items: [
        { name: 'Olive kurta', photo: 'assets/olive_kurta.jpg' },
        { name: 'Cream palazzo', photo: 'assets/cream_palazzo.jpg' },
        { name: 'Tan loafers', photo: 'assets/tan_loafers.jpg' }
      ]
    },
    {
      id: 'look_urban_minimal',
      title: 'Relaxed Urban Minimal',
      occasion: 'City Casual',
      tag: 'Casual',
      caption: 'Deep maroon top paired with dark pleated skirt and white sneakers.',
      previewPhoto: 'assets/model_tryon_maroon.jpg',
      items: [
        { name: 'Maroon top', photo: 'assets/maroon_top.jpg' },
        { name: 'Dark skirt', photo: 'assets/dark_skirt.jpg' },
        { name: 'White sneakers', photo: 'assets/white_sneakers.jpg' }
      ]
    },
    {
      id: 'look_tailored_blazer',
      title: 'Smart Tailored Blazer',
      occasion: 'Meeting',
      tag: 'Work',
      caption: 'Structured smart blazer with dark denim and black trainers.',
      previewPhoto: 'assets/smart_blazer.jpg',
      items: [
        { name: 'Tailored blazer', photo: 'assets/smart_blazer.jpg' },
        { name: 'Dark denim', photo: 'assets/dark_denim.jpg' },
        { name: 'Black trainers', photo: 'assets/black_trainers.jpg' }
      ]
    },
    {
      id: 'look_heritage_kurti',
      title: 'Heritage Indigo Kurti',
      occasion: 'Celebration',
      tag: 'Ethnic',
      caption: 'Handcrafted indigo kurti paired with cream palazzo and brown sandals.',
      previewPhoto: 'assets/indigo_kurti.jpg',
      items: [
        { name: 'Indigo kurti', photo: 'assets/indigo_kurti.jpg' },
        { name: 'Cream palazzo', photo: 'assets/cream_palazzo.jpg' },
        { name: 'Brown sandals', photo: 'assets/brown_sandals.jpg' }
      ]
    },
    {
      id: 'look_terracotta_street',
      title: 'Terracotta City Walk',
      occasion: 'Everyday',
      tag: 'Weekend',
      caption: 'Warm earthy terracotta tee paired with dark denim and white sneakers.',
      previewPhoto: 'assets/terracotta_tee.jpg',
      items: [
        { name: 'Terracotta tee', photo: 'assets/terracotta_tee.jpg' },
        { name: 'Dark denim', photo: 'assets/dark_denim.jpg' },
        { name: 'White sneakers', photo: 'assets/white_sneakers.jpg' }
      ]
    }
  ];

  const plannerState = {
    weekOffset: 0,
    selectedDateKey: null,
    assigningForDateKey: null,
    filterCategory: 'All',
    plannedOutfits: {}
  };

  function getPlannerWeekDays(weekOffset = 0) {
    const now = new Date();
    const currentDay = now.getDay(); // 0 is Sun, 1 is Mon, ... 6 is Sat
    const distanceToMonday = currentDay === 0 ? -6 : 1 - currentDay;
    const monday = new Date(now);
    monday.setDate(now.getDate() + distanceToMonday + (weekOffset * 7));
    monday.setHours(0, 0, 0, 0);

    const days = [];
    const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const dateNum = String(d.getDate()).padStart(2, '0');
      const dateKey = `${year}-${month}-${dateNum}`;
      const isToday = d.toDateString() === now.toDateString();

      days.push({
        dateObj: d,
        dateKey,
        dayName: dayNames[i],
        dayNum: d.getDate(),
        dateDisplay: `${d.getDate()} ${monthNames[d.getMonth()]}`,
        fullDisplay: `${dayNames[i]}, ${d.getDate()} ${monthNames[d.getMonth()]}`,
        isToday
      });
    }
    return days;
  }

  function initPlannerState() {
    try {
      const saved = localStorage.getItem(PLANNER_STORAGE_KEY);
      if (saved) {
        plannerState.plannedOutfits = JSON.parse(saved);
      } else {
        // Initialize with standard starting looks on Monday and Tuesday of current week
        const currentDays = getPlannerWeekDays(0);
        plannerState.plannedOutfits = {
          [currentDays[0].dateKey]: PLANNER_SAMPLE_OUTFITS[0],
          [currentDays[1].dateKey]: PLANNER_SAMPLE_OUTFITS[1]
        };
        savePlannerState();
      }
    } catch (e) {
      console.warn('Could not read planner state:', e);
      plannerState.plannedOutfits = {};
    }

    if (!plannerState.selectedDateKey) {
      const currentDays = getPlannerWeekDays(0);
      const todayDay = currentDays.find(d => d.isToday);
      plannerState.selectedDateKey = todayDay ? todayDay.dateKey : currentDays[0].dateKey;
    }
  }

  function savePlannerState() {
    try {
      localStorage.setItem(PLANNER_STORAGE_KEY, JSON.stringify(plannerState.plannedOutfits));
    } catch (e) {
      console.warn('Could not save planner state:', e);
    }
  }

  function renderWeeklyCalendar() {
    const days = getPlannerWeekDays(plannerState.weekOffset);
    const stripEl = document.getElementById('plannerWeekStrip');
    const streamEl = document.getElementById('weeklyScheduleStream');
    const titleEl = document.getElementById('plannerWeekTitle');
    const subEl = document.getElementById('plannerWeekSub');
    const countEl = document.getElementById('plannerSummaryCount');
    const badgeEl = document.getElementById('plannerSelectedDateBadge');
    const fillEl = document.getElementById('plannerProgressFill');

    // Title & Subtitle for Week Range
    if (titleEl) {
      const first = days[0];
      const last = days[6];
      titleEl.textContent = `${first.dateDisplay} – ${last.dateDisplay}, ${first.dateObj.getFullYear()}`;
    }
    if (subEl) {
      if (plannerState.weekOffset === 0) {
        subEl.textContent = 'This Week (Current)';
      } else if (plannerState.weekOffset === 1) {
        subEl.textContent = 'Next Week';
      } else if (plannerState.weekOffset === -1) {
        subEl.textContent = 'Last Week';
      } else if (plannerState.weekOffset > 1) {
        subEl.textContent = `In ${plannerState.weekOffset} Weeks`;
      } else {
        subEl.textContent = `${Math.abs(plannerState.weekOffset)} Weeks Ago`;
      }
    }

    // Ensure selected date is set
    const hasSelectedInWeek = days.some(d => d.dateKey === plannerState.selectedDateKey);
    if (!hasSelectedInWeek) {
      const todayDay = days.find(d => d.isToday);
      plannerState.selectedDateKey = todayDay ? todayDay.dateKey : days[0].dateKey;
    }

    const selectedDayObj = days.find(d => d.dateKey === plannerState.selectedDateKey) || days[0];
    if (badgeEl) {
      badgeEl.textContent = `Selected: ${selectedDayObj.fullDisplay}`;
    }

    // Count planned days in this active week
    let plannedInWeekCount = 0;
    days.forEach(d => {
      if (plannerState.plannedOutfits[d.dateKey]) {
        plannedInWeekCount++;
      }
    });

    if (countEl) {
      countEl.innerHTML = `<strong>${plannedInWeekCount} of 7</strong> days planned`;
    }
    if (fillEl) {
      const percent = Math.round((plannedInWeekCount / 7) * 100);
      fillEl.style.width = `${percent}%`;
    }

    // Render Weekly Strip
    if (stripEl) {
      stripEl.innerHTML = days.map(day => {
        const isSelected = day.dateKey === plannerState.selectedDateKey;
        const hasPlan = !!plannerState.plannedOutfits[day.dateKey];
        return `
          <div class="day-col ${isSelected ? 'selected-day-col' : ''} ${day.isToday ? 'is-today' : ''}"
               onclick="app.selectPlannerDate('${day.dateKey}', true)"
               title="${day.fullDisplay}${hasPlan ? ' (Outfit Planned)' : ''}">
            <span class="d-name">${day.dayName}</span>
            <span class="d-num ${isSelected ? 'active-bubble' : ''}">${day.dayNum}</span>
            <span class="d-dot ${hasPlan ? 'has-plan' : ''}"></span>
          </div>
        `;
      }).join('');
    }

    // Render Daily Schedule Cards
    if (streamEl) {
      streamEl.innerHTML = days.map(day => {
        const isSelected = day.dateKey === plannerState.selectedDateKey;
        const outfit = plannerState.plannedOutfits[day.dateKey];

        if (outfit) {
          const thumbsHtml = (outfit.items || []).slice(0, 4).map(it =>
            `<img src="${escapeHtml(it.photo)}" alt="${escapeHtml(it.name)}" title="${escapeHtml(it.name)}">`
          ).join('');

          return `
            <div class="day-plan-card has-outfit ${isSelected ? 'selected-day' : ''}"
                 id="card-${day.dateKey}"
                 onclick="app.selectPlannerDate('${day.dateKey}', false)">
              <div class="dp-day-info">
                <strong>${day.dayName}</strong>
                <span>${day.dateDisplay}</span>
                ${day.isToday ? '<span class="dp-today-tag">Today</span>' : ''}
              </div>
              <div class="dp-outfit-preview">
                <div class="dp-outfit-meta">
                  <div class="dp-title-row">
                    <span class="dp-outfit-title">${escapeHtml(outfit.title)}</span>
                    <span class="dp-occ-tag">${escapeHtml(outfit.occasion || outfit.tag || 'Casual')}</span>
                  </div>
                  <div class="dp-thumbs-row">
                    ${thumbsHtml}
                  </div>
                </div>
              </div>
              <div class="dp-actions-row" onclick="event.stopPropagation()">
                <button class="btn-plan-replace" onclick="app.openPlannerOutfitModal('${day.dateKey}')" title="Replace outfit for ${day.fullDisplay}">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 21h5v-5"/></svg>
                  <span>Replace</span>
                </button>
                <button class="btn-plan-remove" onclick="app.removePlannerOutfit('${day.dateKey}')" title="Remove outfit for ${day.fullDisplay}">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                </button>
              </div>
            </div>
          `;
        } else {
          return `
            <div class="day-plan-card empty-day ${isSelected ? 'selected-day' : ''}"
                 id="card-${day.dateKey}"
                 onclick="app.selectPlannerDate('${day.dateKey}', false)">
              <div class="dp-day-info">
                <strong>${day.dayName}</strong>
                <span>${day.dateDisplay}</span>
                ${day.isToday ? '<span class="dp-today-tag">Today</span>' : ''}
              </div>
              <span class="dp-empty-text">No outfit planned yet</span>
              <button class="btn-plan-add" onclick="event.stopPropagation(); app.openPlannerOutfitModal('${day.dateKey}')" title="Plan outfit for ${day.fullDisplay}">
                <span class="btn-plus-icon">+</span>
                <span>Plan</span>
              </button>
            </div>
          `;
        }
      }).join('');
    }
  }

  function selectPlannerDate(dateKey, shouldScroll = true) {
    plannerState.selectedDateKey = dateKey;
    renderWeeklyCalendar();

    if (shouldScroll) {
      const card = document.getElementById(`card-${dateKey}`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }

  function plannerChangeWeek(delta) {
    plannerState.weekOffset += delta;
    renderWeeklyCalendar();
  }

  function plannerJumpToToday() {
    plannerState.weekOffset = 0;
    const days = getPlannerWeekDays(0);
    const todayDay = days.find(d => d.isToday);
    plannerState.selectedDateKey = todayDay ? todayDay.dateKey : days[0].dateKey;
    renderWeeklyCalendar();
    showToast('📅 Jumped to current week.');
  }

  function weeklyPlannerGoBack() {
    goToScreen('today');
  }

  function openWeeklyPlanner() {
    initPlannerState();
    goToScreen('weekly-planning');
  }

  function getAllPlannerOutfits() {
    const list = [...PLANNER_SAMPLE_OUTFITS];
    if (state.savedLooks && Array.isArray(state.savedLooks)) {
      state.savedLooks.forEach((look, idx) => {
        if (!list.some(o => o.id === look.id)) {
          list.push({
            id: look.id || `saved_look_${idx}`,
            title: look.title || look.name || `Saved Look ${idx + 1}`,
            occasion: look.occasion || 'Saved Look',
            tag: 'Saved',
            caption: look.caption || 'From your personal wardrobe collection.',
            previewPhoto: look.previewPhoto || look.photo || (look.items && look.items[0] && look.items[0].photo) || 'assets/model_tryon_navy.jpg',
            items: look.items || []
          });
        }
      });
    }
    return list;
  }

  function openPlannerOutfitModal(dateKey) {
    plannerState.assigningForDateKey = dateKey;
    plannerState.selectedDateKey = dateKey;
    plannerState.filterCategory = 'All';

    const days = getPlannerWeekDays(plannerState.weekOffset);
    const dayObj = days.find(d => d.dateKey === dateKey) || {
      fullDisplay: dateKey
    };

    const modal = document.getElementById('plannerOutfitModal');
    const titleEl = document.getElementById('plannerModalTitle');
    const subEl = document.getElementById('plannerModalSub');
    const existingOutfit = plannerState.plannedOutfits[dateKey];

    if (subEl) {
      subEl.textContent = existingOutfit ? 'Replace Outfit' : 'Plan Outfit';
    }
    if (titleEl) {
      titleEl.textContent = existingOutfit
        ? `Replace look for ${dayObj.fullDisplay}`
        : `Choose look for ${dayObj.fullDisplay}`;
    }

    // Reset filter tabs active state
    document.querySelectorAll('#plannerFilterTabs .planner-filter-tab').forEach((b, idx) => {
      b.classList.toggle('active', idx === 0);
    });

    renderPlannerOutfitsList();

    if (modal) {
      modal.classList.remove('hidden');
    }
  }

  function closePlannerOutfitModal() {
    const modal = document.getElementById('plannerOutfitModal');
    if (modal) {
      modal.classList.add('hidden');
    }
    plannerState.assigningForDateKey = null;
  }

  function filterPlannerOutfits(category, btnEl) {
    plannerState.filterCategory = category;
    document.querySelectorAll('#plannerFilterTabs .planner-filter-tab').forEach(b => {
      b.classList.toggle('active', b === btnEl);
    });
    renderPlannerOutfitsList();
  }

  function renderPlannerOutfitsList() {
    const gridEl = document.getElementById('plannerOutfitsGrid');
    if (!gridEl) return;

    const dateKey = plannerState.assigningForDateKey;
    const currentOutfit = dateKey ? plannerState.plannedOutfits[dateKey] : null;

    const allOutfits = getAllPlannerOutfits();
    let filtered = allOutfits;
    if (plannerState.filterCategory && plannerState.filterCategory !== 'All') {
      filtered = allOutfits.filter(o =>
        (o.tag && o.tag.toLowerCase() === plannerState.filterCategory.toLowerCase()) ||
        (o.occasion && o.occasion.toLowerCase() === plannerState.filterCategory.toLowerCase())
      );
    }

    gridEl.innerHTML = filtered.map(outfit => {
      const isCurrentlyAssigned = currentOutfit && currentOutfit.id === outfit.id;
      const thumbsHtml = (outfit.items || []).slice(0, 4).map(it =>
        `<img src="${escapeHtml(it.photo)}" alt="${escapeHtml(it.name)}" title="${escapeHtml(it.name)}">`
      ).join('');

      return `
        <div class="planner-outfit-pick-card ${isCurrentlyAssigned ? 'currently-assigned' : ''}"
             onclick="app.assignPlannerOutfit('${escapeHtml(outfit.id)}')">
          <img src="${escapeHtml(outfit.previewPhoto)}" class="pick-card-photo" alt="${escapeHtml(outfit.title)}">
          <div class="pick-card-body">
            <div class="pick-card-header">
              <span class="pick-card-title">${escapeHtml(outfit.title)}</span>
              <span class="dp-occ-tag">${escapeHtml(outfit.occasion || outfit.tag)}</span>
            </div>
            <p class="pick-card-caption">${escapeHtml(outfit.caption)}</p>
            <div class="pick-card-thumbs">
              ${thumbsHtml}
            </div>
          </div>
          ${isCurrentlyAssigned
          ? '<span class="badge-current-assigned">✓ Assigned</span>'
          : `<button class="btn-pick-assign" onclick="event.stopPropagation(); app.assignPlannerOutfit('${escapeHtml(outfit.id)}')">${currentOutfit ? 'Select' : 'Assign'}</button>`
        }
        </div>
      `;
    }).join('');
  }

  function assignPlannerOutfit(outfitId) {
    const dateKey = plannerState.assigningForDateKey || plannerState.selectedDateKey;
    if (!dateKey) return;

    const allOutfits = getAllPlannerOutfits();
    const outfit = allOutfits.find(o => o.id === outfitId);
    if (!outfit) return;

    plannerState.plannedOutfits[dateKey] = outfit;
    savePlannerState();
    closePlannerOutfitModal();
    renderWeeklyCalendar();

    const days = getPlannerWeekDays(plannerState.weekOffset);
    const dayObj = days.find(d => d.dateKey === dateKey);
    const dayName = dayObj ? dayObj.fullDisplay : dateKey;
    showToast(`✓ "${outfit.title}" assigned to ${dayName}`);
  }

  function removePlannerOutfit(dateKey) {
    if (!dateKey || !plannerState.plannedOutfits[dateKey]) return;

    const outfit = plannerState.plannedOutfits[dateKey];
    delete plannerState.plannedOutfits[dateKey];
    savePlannerState();
    renderWeeklyCalendar();

    const days = getPlannerWeekDays(plannerState.weekOffset);
    const dayObj = days.find(d => d.dateKey === dateKey);
    const dayName = dayObj ? dayObj.fullDisplay : dateKey;
    showToast(`🗑️ Removed "${outfit.title}" from ${dayName}`);
  }

  // =========================================================================
  // WOOBI AI DIGITAL WARDROBE ENGINE & INTERACTIVE GARMENT EXTRACTOR
  // =========================================================================
  const AI_TRIAL_PRESETS = {
    trial_klass_kombin: {
      id: 'trial_klass_kombin',
      title: 'Klass Kombin Atelier',
      subtitle: 'Formal Editorial Flatlay',
      image: 'assets/placeholder_outfit.jpg',
      garments: [
        {
          id: 'trial_shirt_white_klass',
          name: 'White Poplin Dress Shirt',
          category: 'Shirts',
          type: 'shirt',
          slot: 'top',
          colour: 'White',
          colourHex: '#FFFFFF',
          pattern: 'Solid',
          style: 'Formal',
          occasions: 'Office, Formal, Atelier',
          score: 98,
          cutout: 'assets/navy_shirt.jpg',
          thresholdY: 0.44,
          scores: { color: 96, style: 100, occasion: 98, pref: 94 }
        },
        {
          id: 'trial_trousers_black_klass',
          name: 'Black Pleated Wool Trousers',
          category: 'Pants',
          type: 'pant',
          slot: 'bottom',
          colour: 'Black',
          colourHex: '#18181A',
          pattern: 'Solid',
          style: 'Formal',
          occasions: 'Office, Formal, Evening',
          score: 98,
          cutout: 'assets/beige_chinos.jpg',
          thresholdY: 0.76,
          scores: { color: 98, style: 98, occasion: 96, pref: 92 }
        },
        {
          id: 'trial_shoes_brown_klass',
          name: 'Artisan Derby Brown Shoes',
          category: 'Shoes',
          type: 'shoe',
          slot: 'shoes',
          colour: 'Brown',
          colourHex: '#7C4A28',
          pattern: 'Solid',
          style: 'Formal',
          occasions: 'Office, Formal, Smart Casual',
          score: 98,
          cutout: 'assets/white_sneakers.jpg',
          thresholdY: 1.0,
          scores: { color: 98, style: 96, occasion: 95, pref: 95 }
        }
      ]
    },
    trial_minimal_weekend: {
      id: 'trial_minimal_weekend',
      title: 'Minimalist Weekend',
      subtitle: 'Relaxed Smart Casual',
      image: 'assets/placeholder_outfit.jpg',
      garments: [
        {
          id: 'trial_overshirt_olive_min',
          name: 'Olive Linen Overshirt',
          category: 'Shirts',
          type: 'shirt',
          slot: 'top',
          colour: 'Olive',
          colourHex: '#556B2F',
          pattern: 'Solid',
          style: 'Smart Casual',
          occasions: 'Weekend, Casual, Travel',
          score: 95,
          cutout: 'assets/olive_kurta.jpg',
          thresholdY: 0.44,
          scores: { color: 94, style: 96, occasion: 96, pref: 90 }
        },
        {
          id: 'trial_chinos_cream_min',
          name: 'Beige Relaxed Chinos',
          category: 'Pants',
          type: 'pant',
          slot: 'bottom',
          colour: 'Beige',
          colourHex: '#E6DCB8',
          pattern: 'Solid',
          style: 'Smart Casual',
          occasions: 'Weekend, Casual',
          score: 95,
          cutout: 'assets/beige_chinos.jpg',
          thresholdY: 0.76,
          scores: { color: 95, style: 95, occasion: 95, pref: 92 }
        },
        {
          id: 'trial_sneakers_white_min',
          name: 'Minimalist White Trainers',
          category: 'Shoes',
          type: 'shoe',
          slot: 'shoes',
          colour: 'White',
          colourHex: '#FDFDFD',
          pattern: 'Solid',
          style: 'Casual',
          occasions: 'Weekend, Casual, Everyday',
          score: 96,
          cutout: 'assets/white_sneakers.jpg',
          thresholdY: 1.0,
          scores: { color: 98, style: 95, occasion: 94, pref: 96 }
        }
      ]
    }
  };

  let activeExtractorPresetId = 'trial_klass_kombin';
  let currentExtractedGarment = null;
  let customUploadedImageUrl = null;

  function openAiGarmentExtractorModal(presetIdOrPhoto) {
    const modal = document.getElementById('aiGarmentExtractorModal');
    if (!modal) return;

    if (presetIdOrPhoto && AI_TRIAL_PRESETS[presetIdOrPhoto]) {
      activeExtractorPresetId = presetIdOrPhoto;
      customUploadedImageUrl = null;
    }

    updateExtractorWorkspace();
    modal.classList.remove('hidden');

    const reticle = document.getElementById('aiExtractorReticle');
    if (reticle) reticle.classList.add('hidden');
    const resultCard = document.getElementById('aiExtractedResultCard');
    if (resultCard) resultCard.classList.add('hidden');
    const overlay = document.getElementById('aiProcessingOverlay');
    if (overlay) overlay.classList.add('hidden');
  }

  function closeAiGarmentExtractorModal() {
    const modal = document.getElementById('aiGarmentExtractorModal');
    if (modal) modal.classList.add('hidden');
  }

  function updateExtractorWorkspace() {
    const sourceImg = document.getElementById('aiExtractorSourceImg');
    const subtitle = document.getElementById('aiExtractorSubtitle');
    const btnKlass = document.getElementById('btnTrialKlass');
    const btnWeekend = document.getElementById('btnTrialWeekend');

    if (customUploadedImageUrl) {
      if (sourceImg) sourceImg.src = customUploadedImageUrl;
      if (subtitle) subtitle.textContent = 'Custom Upload • Tap Garment to Segment';
      if (btnKlass) btnKlass.classList.remove('active');
      if (btnWeekend) btnWeekend.classList.remove('active');
      return;
    }

    const preset = AI_TRIAL_PRESETS[activeExtractorPresetId] || AI_TRIAL_PRESETS.trial_klass_kombin;
    if (sourceImg) sourceImg.src = preset.image;
    if (subtitle) subtitle.textContent = `${preset.title} • Meta SAM 2 Segmentation`;

    if (btnKlass) btnKlass.classList.toggle('active', activeExtractorPresetId === 'trial_klass_kombin');
    if (btnWeekend) btnWeekend.classList.toggle('active', activeExtractorPresetId === 'trial_minimal_weekend');
  }

  function switchExtractorPreset(presetId) {
    if (!AI_TRIAL_PRESETS[presetId]) return;
    activeExtractorPresetId = presetId;
    customUploadedImageUrl = null;
    updateExtractorWorkspace();

    const reticle = document.getElementById('aiExtractorReticle');
    if (reticle) reticle.classList.add('hidden');
    const resultCard = document.getElementById('aiExtractedResultCard');
    if (resultCard) resultCard.classList.add('hidden');
  }

  function handleExtractorCustomUpload(event) {
    const file = event.target && event.target.files && event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      customUploadedImageUrl = e.target.result;
      updateExtractorWorkspace();
      const reticle = document.getElementById('aiExtractorReticle');
      if (reticle) reticle.classList.add('hidden');
      const resultCard = document.getElementById('aiExtractedResultCard');
      if (resultCard) resultCard.classList.add('hidden');
      showToast('✓ Photo loaded! Tap any garment to extract.');
    };
    reader.readAsDataURL(file);
  }

  function handleGarmentExtractorTap(event) {
    const container = document.getElementById('aiInteractiveCanvasContainer');
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const clickX = event.clientX - rect.left;
    const clickY = event.clientY - rect.top;
    const normX = Math.max(0, Math.min(1, clickX / rect.width));
    const normY = Math.max(0, Math.min(1, clickY / rect.height));

    const reticle = document.getElementById('aiExtractorReticle');
    if (reticle) {
      reticle.style.left = `${clickX}px`;
      reticle.style.top = `${clickY}px`;
      reticle.classList.remove('hidden');
    }

    const overlay = document.getElementById('aiProcessingOverlay');
    const statusText = document.getElementById('aiProcessingStatus');
    if (overlay) overlay.classList.remove('hidden');
    if (statusText) statusText.textContent = 'SAM 2: Segmenting garment mask...';

    setTimeout(() => {
      if (statusText) statusText.textContent = 'Cropping transparent PNG & scoring...';
    }, 200);

    const runCustomExtraction = (imgUrl, targetCat) => new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const natW = img.naturalWidth || img.width;
          const natH = img.naturalHeight || img.height;
          const scale = Math.min(1, 768 / Math.max(natW, natH));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(natW * scale));
          c.height = Math.max(1, Math.round(natH * scale));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          const processed = processGarmentImageOnDevice(c, { category: targetCat, side: 'front' });
          resolve(processed);
        } catch (err) {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = imgUrl;
    });

    setTimeout(async () => {
      let selectedGarment = null;
      if (customUploadedImageUrl) {
        let segCat = 'shirt';
        let cat = 'Shirts';
        let slot = 'top';
        if (normY >= 0.44 && normY < 0.78) {
          segCat = 'pant';
          cat = 'Pants';
          slot = 'bottom';
        } else if (normY >= 0.78) {
          segCat = 'shoe';
          cat = 'Shoes';
          slot = 'shoes';
        }

        const processed = await runCustomExtraction(customUploadedImageUrl, segCat);
        const sg = processed?.structuredGarment || null;
        const hdColor = processed?.hdColor || { hex: '#243242', intHex: 0x243242 };
        const cutoutUrl = processed?.dataUrl || customUploadedImageUrl;
        const subTitle = sg?.subcategory
          ? sg.subcategory.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
          : (segCat === 'shirt' ? 'Tailored Shirt' : (segCat === 'pant' ? 'Tailored Trousers' : 'Footwear'));
        const patLabel = sg?.pattern
          ? sg.pattern.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
          : 'Solid';
        const styleLabel = Array.isArray(sg?.style) && sg.style.length
          ? sg.style.map(w => w.split('_').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ')).join(', ')
          : 'Smart Casual';

        if (sg?.silhouette === 'skirt') {
          cat = 'Pants';
          slot = 'bottom';
        }

        selectedGarment = {
          id: 'custom_ai_garment_' + Date.now(),
          name: `${subTitle}`,
          category: cat,
          slot: slot,
          colour: hdColor.hex || '#243242',
          colourHex: hdColor.hex || '#243242',
          hdColor,
          color: hdColor.intHex,
          pattern: patLabel,
          style: styleLabel,
          occasions: 'Versatile, Daily',
          score: 97,
          cutout: cutoutUrl,
          patternSwatch: processed?.patternSwatch || null,
          structuredGarment: sg,
          isUserUploaded: true,
          scores: { color: 96, style: 97, occasion: 95, pref: 94 }
        };
      } else {
        const preset = AI_TRIAL_PRESETS[activeExtractorPresetId] || AI_TRIAL_PRESETS.trial_klass_kombin;
        selectedGarment = preset.garments.find(g => normY <= g.thresholdY) || preset.garments[preset.garments.length - 1];
      }

      if (overlay) overlay.classList.add('hidden');
      currentExtractedGarment = selectedGarment;
      renderExtractedGarmentResult(selectedGarment);
    }, 180);
  }

  function renderExtractedGarmentResult(garment) {
    if (!garment) return;

    const resultCard = document.getElementById('aiExtractedResultCard');
    const cutoutImg = document.getElementById('aiExtractorCutoutImg');
    const catPill = document.getElementById('aiResultCategory');
    const scorePill = document.getElementById('aiResultScore');
    const nameEl = document.getElementById('aiResultName');
    const colorDot = document.getElementById('aiResultColorDot');
    const colorText = document.getElementById('aiResultColor');
    const patternText = document.getElementById('aiResultPattern');
    const styleText = document.getElementById('aiResultStyle');
    const occasionsText = document.getElementById('aiResultOccasions');

    const barColor = document.getElementById('barFillColor');
    const barStyle = document.getElementById('barFillStyle');
    const barOccasion = document.getElementById('barFillOccasion');
    const barPref = document.getElementById('barFillPreference');

    if (cutoutImg) cutoutImg.src = garment.cutout;
    if (catPill) catPill.textContent = garment.category;
    if (scorePill) scorePill.textContent = `${garment.score}% Compatibility`;
    if (nameEl) nameEl.textContent = garment.name;
    if (colorDot) colorDot.style.background = garment.colourHex || '#FFFFFF';
    if (colorText) colorText.textContent = garment.colour;
    if (patternText) patternText.textContent = garment.pattern;
    if (styleText) styleText.textContent = garment.style;
    if (occasionsText) occasionsText.textContent = garment.occasions;

    if (garment.scores) {
      if (barColor) barColor.style.width = `${garment.scores.color}%`;
      if (barStyle) barStyle.style.width = `${garment.scores.style}%`;
      if (barOccasion) barOccasion.style.width = `${garment.scores.occasion}%`;
      if (barPref) barPref.style.width = `${garment.scores.pref}%`;
    }

    if (resultCard) {
      resultCard.classList.remove('hidden');
      resultCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function saveExtractedGarmentToWardrobe() {
    if (!currentExtractedGarment) return;

    const sg = currentExtractedGarment.structuredGarment || null;
    const itemId = currentExtractedGarment.id || ('ai_item_' + Date.now());
    const catMapped = currentExtractedGarment.category === 'Pants' ? 'Bottoms'
      : (currentExtractedGarment.category === 'Shoes' ? 'Shoes' : 'Tops');

    const item = {
      id: itemId,
      name: currentExtractedGarment.name,
      category: catMapped,
      subCategory: currentExtractedGarment.category,
      photo: currentExtractedGarment.cutout,
      photoFront: currentExtractedGarment.cutout,
      patternSwatch: currentExtractedGarment.patternSwatch || null,
      structuredGarment: sg,
      sleeveType: sg?.sleeve_type || null,
      collarType: sg?.collar_type || null,
      pattern: sg?.pattern || currentExtractedGarment.pattern || 'solid',
      condition: 'clean',
      fit: sg?.fit || 'regular',
      hdColor: currentExtractedGarment.hdColor || (currentExtractedGarment.colourHex ? { hex: currentExtractedGarment.colourHex, intHex: parseInt(currentExtractedGarment.colourHex.replace('#', ''), 16) } : null),
      color: currentExtractedGarment.color !== undefined ? currentExtractedGarment.color : (currentExtractedGarment.colourHex ? parseInt(currentExtractedGarment.colourHex.replace('#', ''), 16) : null),
      isUserUploaded: !!(currentExtractedGarment.isUserUploaded || String(currentExtractedGarment.cutout || '').startsWith('data:')),
      style: currentExtractedGarment.style,
      occasions: [currentExtractedGarment.occasions]
    };

    if (typeof addBatchClothesToWardrobe === 'function') {
      addBatchClothesToWardrobe([item]);
    } else {
      WARDROBE_ITEMS.unshift(item);
      if (Array.isArray(state.wardrobe)) state.wardrobe.unshift(item);
      persistWardrobe();
      if (typeof renderWardrobeGrid === 'function') renderWardrobeGrid();
      if (typeof updateWardrobeCounts === 'function') updateWardrobeCounts();
      showToast(`✓ Added "${item.name}" to your Wardrobe!`);
    }

    currentExtractedGarment._savedWardrobeItem = item;
    closeAiGarmentExtractorModal();
    return item;
  }

  function saveAndEquipExtractedGarment() {
    if (!currentExtractedGarment) return;
    const g = currentExtractedGarment;
    const savedItem = saveExtractedGarmentToWardrobe();

    if (savedItem && typeof wardrobeEquipToMannequin === 'function') {
      wardrobeEquipToMannequin(savedItem);
    } else {
      if (typeof goToScreen === 'function') goToScreen('today');
    }
    showToast(`✨ Equipped "${g.name}" onto 3D Mannequin!`);
  }

  let currentDecomposedList = [];

  function decomposeAllGarmentsFromPhoto() {
    const shelf = document.getElementById('aiDecomposedShelf');
    const grid = document.getElementById('decomposedItemsGrid');
    const overlay = document.getElementById('aiProcessingOverlay');
    const statusText = document.getElementById('aiProcessingStatus');

    if (overlay) overlay.classList.remove('hidden');
    if (statusText) statusText.textContent = 'Scanning photo for all clothing items...';

    setTimeout(() => {
      if (statusText) statusText.textContent = 'Separating & categorizing into Shirts, Pants, Shoes...';
    }, 200);

    const runZoneExtraction = (imgUrl, segCat) => new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const natW = img.naturalWidth || img.width;
          const natH = img.naturalHeight || img.height;
          const scale = Math.min(1, 768 / Math.max(natW, natH));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(natW * scale));
          c.height = Math.max(1, Math.round(natH * scale));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          resolve(processGarmentImageOnDevice(c, { category: segCat, side: 'front' }));
        } catch (err) {
          resolve(null);
        }
      };
      img.onerror = () => resolve(null);
      img.src = imgUrl;
    });

    setTimeout(async () => {
      let items = [];
      if (customUploadedImageUrl) {
        const [topRes, botRes] = await Promise.all([
          runZoneExtraction(customUploadedImageUrl, 'shirt'),
          runZoneExtraction(customUploadedImageUrl, 'pant')
        ]);

        const topSg = topRes?.structuredGarment || null;
        const botSg = botRes?.structuredGarment || null;
        const topName = topSg?.subcategory
          ? topSg.subcategory.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
          : 'Extracted Top';
        const botName = botSg?.subcategory
          ? botSg.subcategory.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
          : 'Extracted Bottoms';

        items = [
          {
            id: 'decomp_custom_shirt_' + Date.now(),
            name: topName,
            category: 'Shirts',
            drawer: 'Shirts Drawer',
            color: topRes?.hdColor?.hex || '#243242',
            colorHex: topRes?.hdColor?.hex || '#243242',
            hdColor: topRes?.hdColor || null,
            structuredGarment: topSg,
            patternSwatch: topRes?.patternSwatch || null,
            cutout: topRes?.dataUrl || customUploadedImageUrl,
            isUserUploaded: true
          },
          {
            id: 'decomp_custom_pant_' + Date.now(),
            name: botName,
            category: 'Pants',
            drawer: 'Pants Drawer',
            color: botRes?.hdColor?.hex || '#334155',
            colorHex: botRes?.hdColor?.hex || '#334155',
            hdColor: botRes?.hdColor || null,
            structuredGarment: botSg,
            patternSwatch: botRes?.patternSwatch || null,
            cutout: botRes?.dataUrl || customUploadedImageUrl,
            isUserUploaded: true
          }
        ];
      } else {
        const preset = AI_TRIAL_PRESETS[activeExtractorPresetId] || AI_TRIAL_PRESETS.trial_klass_kombin;
        items = preset.garments.map(g => ({
          id: g.id + '_' + Date.now(),
          name: g.name,
          category: g.category,
          drawer: g.category + ' Drawer',
          color: g.colour,
          colorHex: g.colourHex,
          cutout: g.cutout
        }));
      }

      if (overlay) overlay.classList.add('hidden');
      currentDecomposedList = items;

      if (grid) {
        grid.innerHTML = items.map(item => `
          <div class="decomposed-item-card">
            <span class="decomposed-cat-badge">${item.category}</span>
            <div class="decomposed-thumb-box">
              <img src="${item.cutout}" alt="${item.name}">
            </div>
            <div class="decomposed-name" title="${item.name}">${item.name}</div>
            <span class="decomposed-drawer-tag">📁 ${item.drawer}</span>
          </div>
        `).join('');
      }

      if (shelf) {
        shelf.classList.remove('hidden');
        shelf.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }

      showToast(`⚡ Separated ${items.length} garments into distinct categories!`);
    }, 200);
  }

  function saveAllDecomposedGarments() {
    if (!currentDecomposedList || currentDecomposedList.length === 0) return;

    const newWardrobeItems = currentDecomposedList.map(item => ({
      id: item.id,
      name: item.name,
      category: item.category === 'Pants' ? 'Bottoms' : (item.category === 'Shoes' ? 'Shoes' : 'Tops'),
      photo: item.cutout,
      photoFront: item.cutout,
      patternSwatch: item.patternSwatch || null,
      structuredGarment: item.structuredGarment || null,
      hdColor: item.hdColor || null,
      isUserUploaded: !!(item.isUserUploaded || String(item.cutout || '').startsWith('data:')),
      condition: 'clean',
      fit: item.structuredGarment?.fit || 'regular',
      color: item.hdColor?.intHex || item.colorHex || item.color
    }));

    if (typeof addBatchClothesToWardrobe === 'function') {
      addBatchClothesToWardrobe(newWardrobeItems);
    } else {
      newWardrobeItems.forEach(item => state.wardrobe.unshift(item));
      if (typeof renderWardrobeGrid === 'function') renderWardrobeGrid();
      if (typeof updateWardrobeCounts === 'function') updateWardrobeCounts();
    }

    closeAiGarmentExtractorModal();
    showToast(`✓ All ${newWardrobeItems.length} items saved into your organized Wardrobe! ✨`);
  }

  function init() {
    if (typeof window !== 'undefined' && window.appBootstrap && typeof window.appBootstrap.start === 'function') {
      window.appBootstrap.start();
    }
    loadPersistedCapturedWardrobe();
    hydratePersistentState();
    initSavedLooksManager();
    renderSavedLooks();
    initStreakState();
    initPlannerState();

    renderCurrentLook();
    renderWardrobeGrid();
    updateWardrobeCounts();

    // Hydrate saved appearance and studio theme preferences
    try {
      const sm = getSettingsManager();
      if (sm && sm.appearance) {
        const cur = sm.appearance.getAppearance();
        if (cur) {
          const themeToSet = (cur.appTheme === 'dark' || cur.appTheme === 'system') ? 'light' : (cur.appTheme || 'light');
          setAppTheme(themeToSet);
          if (cur.studioTheme) setStudioTheme(cur.studioTheme);
          if (cur.highContrast && typeof toggleHighContrast === 'function') {
            toggleHighContrast(cur.highContrast);
          }
        }
      }
    } catch (e) {
      console.warn('Could not hydrate appearance settings:', e);
    }

    // Initialize 3D Mannequin Testing Dock with current avatar preferences
    setTimeout(() => {
      const g = (window.Studio3D && window.Studio3D.avatarConfig && window.Studio3D.avatarConfig.gender) || 'female';
      serenSyncAnatomyPanel(g);
      serenUpdateTesterPills();
    }, 200);

    // Check URL parameters for direct screen access or first-time launch flow
    const params = new URLSearchParams(window.location.search);
    const requestedScreen = params.get('screen');

    let hasCompletedWelcome = false;
    try {
      hasCompletedWelcome = (localStorage.getItem('woobi_welcome_seen') === 'true' &&
                             localStorage.getItem('woobi_user_registered') === 'true' &&
                             localStorage.getItem('woobi_onboarding_completed') === 'true');
    } catch (e) {
      hasCompletedWelcome = false;
    }

    if (requestedScreen) {
      goToScreen(requestedScreen === 'virtual-studio' ? 'today' : requestedScreen);
    } else if (!hasCompletedWelcome) {
      // First-time app open: route to Atelier Login screen
      goToScreen('signin');
    } else {
      // Returning user: go straight to 3D Virtual Studio / Today
      goToScreen('today');
    }

    // Schedule speculative idle preloading for high-frequency secondary screens
    scheduleIdlePreload();
  }

  function scheduleIdlePreload() {
    const runPreload = () => {
      try {
        if (typeof renderSavedLooks === 'function') {
          renderSavedLooks();
        }
        if (typeof renderWeeklyCalendar === 'function') {
          renderWeeklyCalendar();
        }
        if (typeof renderSwapGrid === 'function') {
          const swapGrid = document.getElementById('swapOptionsGrid');
          if (swapGrid && !swapGrid.hasChildNodes()) {
            renderSwapGrid(state.activeSwapSlot || 'footwear');
          }
        }
        if (typeof updateProfileScreenData === 'function') {
          updateProfileScreenData();
        }
        if (typeof updateSubscriptionUI === 'function') {
          updateSubscriptionUI();
        }
        if (typeof updateStylistWardrobeStats === 'function') {
          updateStylistWardrobeStats();
        }
      } catch (err) {
        console.warn('Preload idle task warning:', err);
      }
    };

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      window.requestIdleCallback(runPreload, { timeout: 1500 });
    } else {
      setTimeout(runPreload, 300);
    }
  }

  // =========================================================================
  // HARDWARE BACK BUTTON & TWO-WAY PHONE CALL EXIT SLIDER
  // =========================================================================
  let _callSliderPuckBound = false;

  function showExitCallModal() {
    const modal = document.getElementById('exitCallSliderModal');
    if (!modal) return;
    modal.classList.remove('hidden');
    modal.setAttribute('aria-hidden', 'false');

    const puck = document.getElementById('callSliderPuck');
    if (puck) {
      puck.style.transform = 'translate(-50%, -50%)';
      puck.style.background = '#FFFFFF';
    }

    if (!_callSliderPuckBound) {
      _callSliderPuckBound = true;
      initCallSliderInteraction();
    }
  }

  function dismissExitCallModal() {
    const modal = document.getElementById('exitCallSliderModal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.setAttribute('aria-hidden', 'true');
    const puck = document.getElementById('callSliderPuck');
    if (puck) {
      puck.style.transform = 'translate(-50%, -50%)';
      puck.style.background = '#FFFFFF';
    }
  }

  function exitAppConfirmed() {
    dismissExitCallModal();
    if (typeof window !== 'undefined' && window.AndroidThemeBridge && typeof window.AndroidThemeBridge.exitApp === 'function') {
      window.AndroidThemeBridge.exitApp();
    } else if (typeof window !== 'undefined' && typeof window.close === 'function') {
      window.close();
    } else {
      showToast('Exiting Woobi Atelier...');
    }
  }

  function initCallSliderInteraction() {
    const puck = document.getElementById('callSliderPuck');
    const track = document.getElementById('callSliderTrack');
    if (!puck || !track) return;

    let isDragging = false;
    let startX = 0;
    let currentDeltaX = 0;
    const threshold = 70; // px distance to trigger action

    function onPointerDown(clientX) {
      isDragging = true;
      startX = clientX;
      currentDeltaX = 0;
      puck.classList.add('dragging');
    }

    function onPointerMove(clientX) {
      if (!isDragging) return;
      currentDeltaX = clientX - startX;
      // Clamp between -95px and +95px
      const clampedX = Math.max(-95, Math.min(95, currentDeltaX));
      puck.style.transform = `translate(calc(-50% + ${clampedX}px), -50%)`;

      // Visual feedback: green on right (attend), red on left (cut)
      if (clampedX > 15) {
        const ratio = Math.min(1, clampedX / threshold);
        puck.style.background = `rgb(${Math.round(255 - ratio * 203)}, ${Math.round(255 - ratio * 56)}, ${Math.round(255 - ratio * 166)})`;
      } else if (clampedX < -15) {
        const ratio = Math.min(1, Math.abs(clampedX) / threshold);
        puck.style.background = `rgb(255, ${Math.round(255 - ratio * 186)}, ${Math.round(255 - ratio * 197)})`;
      } else {
        puck.style.background = '#FFFFFF';
      }
    }

    function onPointerUp() {
      if (!isDragging) return;
      isDragging = false;
      puck.classList.remove('dragging');

      if (currentDeltaX >= threshold) {
        // Swiped RIGHT -> Attend / Stay (No Exit)
        dismissExitCallModal();
        showToast('✓ Resumed in Woobi Studio');
      } else if (currentDeltaX <= -threshold) {
        // Swiped LEFT -> Cut / Decline (Yes Exit)
        exitAppConfirmed();
      } else {
        // Snap back to center
        puck.style.transform = 'translate(-50%, -50%)';
        puck.style.background = '#FFFFFF';
      }
    }

    // Touch events
    puck.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) onPointerDown(e.touches[0].clientX);
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
      if (isDragging && e.touches.length === 1) onPointerMove(e.touches[0].clientX);
    }, { passive: true });

    window.addEventListener('touchend', onPointerUp, { passive: true });
    window.addEventListener('touchcancel', onPointerUp, { passive: true });

    // Mouse events
    puck.addEventListener('mousedown', (e) => {
      onPointerDown(e.clientX);
    });

    window.addEventListener('mousemove', (e) => {
      if (isDragging) onPointerMove(e.clientX);
    });

    window.addEventListener('mouseup', onPointerUp);
  }

  function handleHardwareBack() {
    const d = document;

    // 1. If Exit Call Slider Modal is already open, pressing back again immediately exits the app!
    const exitModal = d.getElementById('exitCallSliderModal');
    if (exitModal && !exitModal.classList.contains('hidden')) {
      exitAppConfirmed();
      return 'exit';
    }

    // 2. Dismiss any open modals, sheets, drawers, or cards
    const dismissChecks = [
      // Mannequin quick picker card & backdrop
      { sel: '#mannequinQuickPickerCard.visible, #mannequinQuickPickerCard:not(.hidden)', fn: () => { if (app.closeMannequinQuickPicker) app.closeMannequinQuickPicker(); } },
      // Studio Wardrobe Sheet, Vanity Sheet, Review Modal, Garment Change Modal & Daily Looks Drawer
      { sel: '#serenWardrobeSheet:not(.hidden)', fn: () => { if (app.serenToggleWardrobe) app.serenToggleWardrobe(false); } },
      { sel: '#serenVanitySheet:not(.hidden)', fn: () => { if (app.serenCloseVanity) app.serenCloseVanity(); } },
      { sel: '#serenReviewModal:not(.hidden)', fn: () => { if (app.serenCloseReview) app.serenCloseReview(); } },
      { sel: '#recChangeGarmentModal:not(.hidden)', fn: () => { if (app.closeChangeGarmentModal) app.closeChangeGarmentModal(); } },
      { sel: '#dailyLooksDrawer:not(.hidden)', fn: () => { if (app.serenToggleDailyLooks) app.serenToggleDailyLooks(false); } },
      // Vanity Drawer
      { sel: '#vanityDrawer:not(.hidden)', fn: () => { if (app.serenCloseVanity) app.serenCloseVanity(); } },
      // Clothing capture & review modals
      { sel: '#clothingCaptureReviewModal:not(.hidden)', fn: () => { const m = d.getElementById('clothingCaptureReviewModal'); if (m) m.classList.add('hidden'); } },
      { sel: '#clothingCaptureCameraModal:not(.hidden)', fn: () => { if (app.closeClothingCamera) app.closeClothingCamera(); else { const m = d.getElementById('clothingCaptureCameraModal'); if (m) m.classList.add('hidden'); } } },
      { sel: '#clothingCaptureMenuModal:not(.hidden)', fn: () => { const m = d.getElementById('clothingCaptureMenuModal'); if (m) m.classList.add('hidden'); } },
      // Zoomed cards and drawers
      { sel: '.w-zoomed-card.active, #wZoomedCard.active', fn: () => { if (window.closeWardrobeZoom) window.closeWardrobeZoom(); } },
      { sel: '.pw-zoomed-card.pw-zoomed-card--visible', fn: () => { const b = d.querySelector('.pw-zoomed-close'); if (b) b.click(); } },
      { sel: '.pw-drawer:not(.pw-drawer--hidden)', fn: () => { const b = d.querySelector('.pw-close-btn'); if (b) b.click(); } },
      { sel: '#mannequinDropdownMenu.open, #atmosphereDropdownMenu.open, #mannequinDropdownMenu.show, #atmosphereDropdownMenu.show', fn: () => { if (app.toggleMannequinDropdown) app.toggleMannequinDropdown(false); if (app.toggleAtmosphereDropdown) app.toggleAtmosphereDropdown(false); } },
      { sel: '.seren-sheet-backdrop:not(.hidden)', fn: () => { if (app.closeSerenSheets) app.closeSerenSheets(); else { const s = d.querySelector('.seren-sheet-backdrop:not(.hidden)'); if (s) s.classList.add('hidden'); } } },
      // Streak details, memories & calendar modals
      { sel: '#memoryDetailModal:not(.hidden)', fn: () => { const m = d.getElementById('memoryDetailModal'); if (m) m.classList.add('hidden'); } },
      { sel: '#outfitMemoriesModal:not(.hidden)', fn: () => { const m = d.getElementById('outfitMemoriesModal'); if (m) m.classList.add('hidden'); } },
      { sel: '#photoExportModal:not(.hidden)', fn: () => { const m = d.getElementById('photoExportModal'); if (m) m.classList.add('hidden'); } },
      { sel: '#missedStreakModal:not(.hidden)', fn: () => { const m = d.getElementById('missedStreakModal'); if (m) m.classList.add('hidden'); } },
      { sel: '#streakDetailsModal:not(.hidden), .streak-modal-backdrop:not(.hidden), .sub-modal-backdrop:not(.hidden)', fn: () => { if (app.closeStreakModal) app.closeStreakModal(); const b = d.querySelector('.streak-modal-backdrop:not(.hidden) .streak-modal-close, .sub-modal-backdrop:not(.hidden) .sub-modal-close'); if (b) b.click(); } },
      { sel: '#weeklyCalendarModal:not(.hidden)', fn: () => { const m = d.getElementById('weeklyCalendarModal'); if (m) m.classList.add('hidden'); } },
      { sel: '.planner-modal-backdrop:not(.hidden), #plannerOutfitModal:not(.hidden)', fn: () => { if (app.closePlannerOutfitModal) app.closePlannerOutfitModal(); } },
      { sel: '#outfitCameraModal:not(.hidden)', fn: () => { if (app.closeCameraModal) app.closeCameraModal(); } },
      { sel: '#memoriesModal:not(.hidden)', fn: () => { if (app.closeMemoriesModal) app.closeMemoriesModal(); } },
      { sel: '#clothingCameraModal:not(.hidden)', fn: () => { if (app.closeClothingCamera) app.closeClothingCamera(); } },
      { sel: '#userFaceModal:not(.hidden)', fn: () => { if (app.closeUserFaceModal) app.closeUserFaceModal(); } },
      { sel: '.condition-modal-backdrop:not(.hidden), #itemConditionModal:not(.hidden)', fn: () => { const b = d.getElementById('itemConditionModal'); if (b) b.classList.add('hidden'); } },
      { sel: '#fashnTryOnModal:not(.hidden)', fn: () => { if (app.closeFashnTryOnModal) app.closeFashnTryOnModal(); } },
      { sel: '.ai-extractor-modal-backdrop:not(.hidden), #aiGarmentExtractorModal:not(.hidden)', fn: () => { if (app.closeAiExtractorModal) app.closeAiExtractorModal(); if (app.closeAiGarmentExtractorModal) app.closeAiGarmentExtractorModal(); } }
    ];

    for (let i = 0; i < dismissChecks.length; i++) {
      if (d.querySelector(dismissChecks[i].sel)) {
        dismissChecks[i].fn();
        return 'handled';
      }
    }

    // 3. On auth/welcome screens, ask to exit rather than bypassing into studio
    if (state.currentScreen === 'welcome' || state.currentScreen === 'signin') {
      showExitCallModal();
      return 'handled';
    }

    // 4. Sub-screen navigation: pop history without re-pushing currentScreen (prevents back-button loop)
    if (state.currentScreen && state.currentScreen !== 'today') {
      let prev = _navigationHistory.pop();
      while (prev && (prev === state.currentScreen || prev === 'welcome' || prev === 'signin')) {
        prev = _navigationHistory.pop();
      }
      if (prev && prev !== 'welcome' && prev !== 'signin') {
        goToScreen(prev, { skipHistory: true });
      } else {
        goToScreen('today', { skipHistory: true });
      }
      return 'handled';
    }

    // 5. On Home/Today screen: Show Two-Way Call Exit Slider
    showExitCallModal();
    return 'handled';
  }

  // =========================================================================
  // FASHN VTON v1.5 PHOTOREALISTIC PIXEL-SPACE TRY-ON CONTROLLER
  // =========================================================================
  const fashnVtonState = {
    client: null,
    personImage: null,
    garmentImage: 'assets/navy_shirt.jpg',
    garmentName: 'Navy shirt',
    category: 'tops',
    subcategory: 'shirt',
    garmentPhotoType: 'flat-lay',
    imageContext: null,
    numTimesteps: 30,
    resultImage: null,
    isRunning: false
  };

  function getFashnClient() {
    if (!fashnVtonState.client && window.WoobiTryOn && typeof window.WoobiTryOn.createFashnVtonClient === 'function') {
      fashnVtonState.client = window.WoobiTryOn.createFashnVtonClient();
    }
    return fashnVtonState.client;
  }

  let _hunyuan3DClient = null;
  function getHunyuan3DClient() {
    if (!_hunyuan3DClient && window.WoobiTryOn && typeof window.WoobiTryOn.createHunyuan3DClient === 'function') {
      _hunyuan3DClient = window.WoobiTryOn.createHunyuan3DClient();
    }
    return _hunyuan3DClient;
  }

  let _openTryOnClient = null;
  function getOpenTryOnClient() {
    if (!_openTryOnClient && window.WoobiTryOn && typeof window.WoobiTryOn.createOpenTryOnClient === 'function') {
      _openTryOnClient = window.WoobiTryOn.createOpenTryOnClient();
    }
    return _openTryOnClient;
  }

  async function generateHunyuan3DGarment(params = {}) {
    const client = getHunyuan3DClient();
    if (!client) return { success: false, error: 'Hunyuan3DClient not initialized' };
    return client.generate3DGarment(params);
  }

  async function invokeOpenTryOn(params = {}) {
    const client = getOpenTryOnClient();
    if (!client) return { success: false, error: 'OpenTryOnClient not initialized' };
    return client.invokeModel(params);
  }

  async function refreshFashnStatusBadge() {
    const badge = document.getElementById('fashnEngineStatusBadge');
    const client = getFashnClient();
    if (!badge) return;
    if (!client) {
      badge.textContent = '✨ FASHN VTON v1.5 · Initializing...';
      return;
    }
    const res = await client.getStatus();
    if (res && res.success && res.data) {
      const prov = res.data.activeProvider;
      const label = prov === 'local-python'
        ? `Local PyTorch (${res.data.providers['local-python'].device})`
        : (prov === 'fashn-api' ? 'FASHN Cloud API' : 'HuggingFace ZeroGPU');
      badge.textContent = `✨ FASHN VTON v1.5 · ${label}`;
    } else {
      badge.textContent = '✨ FASHN VTON v1.5 · Configure Backend URL';
    }
  }

  function _syncFashnPillGroup(groupId, activeVal) {
    const grp = document.getElementById(groupId);
    if (!grp) return;
    grp.querySelectorAll('.fashn-opt-pill').forEach((btn) => {
      btn.classList.toggle('active', String(btn.dataset.val) === String(activeVal));
    });
  }

  // ===========================================================================================
  // OPEN-SOURCE NOTICES (Settings). Licence texts are bundled files; nothing is fetched remotely.
  // ===========================================================================================
  const OPEN_SOURCE_NOTICES = [
    { name: 'MediaPipe Tasks Vision 1.3.0 (@mediapipe/tasks-vision)', licence: 'Apache License 2.0', copyright: 'Copyright Google LLC',
      use: 'On-device garment suggestions and cutout', files: ['libs/mediapipe/tasks-vision/LICENSE', 'libs/mediapipe/tasks-vision/NOTICE'],
      modified: 'Modified by Woobi: vision_bundle.mjs was changed to disable usage logging (the bundled logger that sent usage data to odml.pa.googleapis.com is replaced by an inert stub). No other changes.' },
    { name: 'MediaPipe models: EfficientNet-Lite0 image classifier, selfie_multiclass_256x256 segmenter', licence: 'Apache License 2.0', copyright: 'Copyright Google LLC',
      use: 'On-device garment type and clothes mask', files: ['libs/mediapipe/tasks-vision/LICENSE'] },
    { name: 'MediaPipe Face Mesh 0.4.1633559619 (@mediapipe/face_mesh)', licence: 'Apache License 2.0', copyright: 'Copyright Google LLC',
      use: 'Face landmarks for the personalised 3D avatar', files: ['libs/mediapipe/face_mesh/LICENSE'] },
    { name: 'DM Serif Display', licence: 'SIL Open Font License 1.1', copyright: 'Copyright 2014-2018 Adobe, with Reserved Font Name ‘Source’. Copyright 2019 Google LLC.',
      use: 'Typography', files: ['libs/fonts/OFL-dm-serif-display.txt'] },
    { name: 'Plus Jakarta Sans', licence: 'SIL Open Font License 1.1', copyright: 'Copyright 2020 The Plus Jakarta Sans Project Authors',
      use: 'Typography', files: ['libs/fonts/OFL-plus-jakarta-sans.txt'] },
    { name: 'Playfair Display', licence: 'SIL Open Font License 1.1', copyright: 'Copyright 2017 The Playfair Display Project Authors, with Reserved Font Name “Playfair Display”',
      use: 'Typography', files: ['libs/fonts/OFL-playfair-display.txt'] },
    { name: 'Caveat', licence: 'SIL Open Font License 1.1', copyright: 'Copyright 2014 The Caveat Project Authors',
      use: 'Typography (sign-in)', files: ['libs/fonts/OFL-caveat.txt'] }
  ];

  function openOpenSourceNotices() {
    let overlay = document.getElementById('openSourceNoticesOverlay');
    if (overlay) { overlay.classList.remove('hidden'); return; }
    const esc = (s) => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
    overlay = document.createElement('div');
    overlay.id = 'openSourceNoticesOverlay';
    overlay.className = 'oss-notices-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Open-source notices');
    overlay.innerHTML = `
      <div class="oss-notices-sheet">
        <div class="oss-notices-header">
          <h2>Open-source notices</h2>
          <button type="button" class="oss-notices-close" onclick="app.closeOpenSourceNotices()" aria-label="Close">×</button>
        </div>
        <p class="oss-notices-intro">Woobi includes the following open-source software, models and fonts. All of them run on your device.</p>
        ${OPEN_SOURCE_NOTICES.map((n, i) => `
          <section class="oss-notice">
            <h3>${esc(n.name)}</h3>
            <div class="oss-notice-meta">${esc(n.licence)} · ${esc(n.copyright)}</div>
            <div class="oss-notice-use">${esc(n.use)}</div>
            ${n.modified ? `<div class="oss-notice-modified">${esc(n.modified)}</div>` : ''}
            <div class="oss-notice-files">${n.files.map((f, j) => `<button type="button" onclick="app.showOpenSourceLicenceText(${i}, ${j}, this)">View ${esc(f.split('/').pop())}</button>`).join('')}</div>
            <pre class="oss-notice-text hidden"></pre>
          </section>`).join('')}
      </div>`;
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeOpenSourceNotices(); });
    document.body.appendChild(overlay);
  }

  function closeOpenSourceNotices() {
    const overlay = document.getElementById('openSourceNoticesOverlay');
    if (overlay) overlay.classList.add('hidden');
  }

  async function showOpenSourceLicenceText(noticeIndex, fileIndex, button) {
    const notice = OPEN_SOURCE_NOTICES[noticeIndex];
    const pre = button && button.closest('.oss-notice') ? button.closest('.oss-notice').querySelector('.oss-notice-text') : null;
    if (!notice || !pre) return;
    const file = notice.files[fileIndex];
    if (!pre.classList.contains('hidden') && pre.dataset.file === file) { pre.classList.add('hidden'); return; }
    pre.textContent = 'Loading…';
    pre.dataset.file = file;
    pre.classList.remove('hidden');
    try {
      const res = await fetch(file); // bundled file, same origin
      pre.textContent = res.ok ? await res.text() : `Licence file not found: ${file}`;
    } catch (err) {
      pre.textContent = `Could not open ${file}`;
    }
  }

  function isAiTryOnEnabled() {
    const flags = (typeof window !== 'undefined' && window.WOOBI_FEATURES) || {};
    return flags.aiTryOn === true;
  }

  function openFashnTryOnModal(presetItem = null) {
    // Feature flag: photoreal try-on needs a GPU service that is not part of this release.
    if (!isAiTryOnEnabled()) {
      showToast('✨ AI Try-On is coming soon');
      return;
    }
    const modal = document.getElementById('fashnTryOnModal');
    if (!modal) return;
    const menu = document.getElementById('mannequinDropdownMenu');
    if (menu) menu.classList.remove('show');

    // Pre-populate garment from preset item or currently equipped wardrobe top
    const activeTopName = state.activeLook?.top || 'Navy shirt';
    const item = presetItem
      || (Array.isArray(WARDROBE_ITEMS) ? WARDROBE_ITEMS.find(i => i.name === activeTopName) : null)
      || (Array.isArray(WARDROBE_ITEMS) ? WARDROBE_ITEMS[0] : null);

    const client = getFashnClient();
    if (item) {
      fashnVtonState.garmentImage = item.photoFront || item.photo || 'assets/navy_shirt.jpg';
      fashnVtonState.garmentName = item.name || 'Garment';
      fashnVtonState.subcategory = item.structuredGarment?.subcategory || item.category || '';
      fashnVtonState.imageContext = item.structuredGarment?.imageContext || null;
      fashnVtonState.category = client
        ? client.mapCategory(item.category || 'tops', fashnVtonState.subcategory)
        : 'tops';
      fashnVtonState.garmentPhotoType =
        fashnVtonState.imageContext?.photo_mode === 'worn_by_person' ? 'model' : 'flat-lay';
    }

    // Default person preview to clean Studio 3D mannequin snapshot if no custom person uploaded yet
    if (!fashnVtonState.personImage && client) {
      const snap = client.captureStudioMannequinSnapshot();
      if (snap) fashnVtonState.personImage = snap;
    }

    const gImg = document.getElementById('fashnGarmentImg');
    if (gImg && fashnVtonState.garmentImage) gImg.src = fashnVtonState.garmentImage;

    const pImg = document.getElementById('fashnPersonImg');
    const pPh = document.getElementById('fashnPersonPlaceholder');
    if (pImg && fashnVtonState.personImage) {
      pImg.src = fashnVtonState.personImage;
      pImg.classList.remove('hidden');
      if (pPh) pPh.classList.add('hidden');
    }

    _syncFashnPillGroup('fashnCatGroup', fashnVtonState.category);
    _syncFashnPillGroup('fashnPhotoTypeGroup', fashnVtonState.garmentPhotoType);
    _syncFashnPillGroup('fashnStepsGroup', fashnVtonState.numTimesteps);

    modal.classList.remove('hidden');
    refreshFashnStatusBadge();
  }

  function openModalGarmentInFashn() {
    const itemId = state.activeEditingItemId;
    const item = WARDROBE_ITEMS.find(i => i.id === itemId)
      || (state.wardrobe && state.wardrobe.find(i => i.id === itemId))
      || null;
    closeConditionModal();
    openFashnTryOnModal(item);
  }

  function closeFashnTryOnModal() {
    const modal = document.getElementById('fashnTryOnModal');
    if (modal) modal.classList.add('hidden');
  }

  function captureMannequinForFashn() {
    const client = getFashnClient();
    if (!client) return;
    const snap = client.captureStudioMannequinSnapshot();
    if (!snap) {
      showToast('Could not capture 3D mannequin snapshot. Please upload a photo instead.');
      return;
    }
    fashnVtonState.personImage = snap;
    const pImg = document.getElementById('fashnPersonImg');
    const pPh = document.getElementById('fashnPersonPlaceholder');
    if (pImg) {
      pImg.src = snap;
      pImg.classList.remove('hidden');
    }
    if (pPh) pPh.classList.add('hidden');
    showToast('📸 Captured 3D Studio Mannequin photo for FASHN VTON v1.5');
  }

  function handleFashnPersonFile(event) {
    const file = event?.target?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      fashnVtonState.personImage = e.target.result;
      const pImg = document.getElementById('fashnPersonImg');
      const pPh = document.getElementById('fashnPersonPlaceholder');
      if (pImg) {
        pImg.src = fashnVtonState.personImage;
        pImg.classList.remove('hidden');
      }
      if (pPh) pPh.classList.add('hidden');
    };
    reader.readAsDataURL(file);
  }

  function handleFashnGarmentFile(event) {
    const file = event?.target?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      fashnVtonState.garmentImage = e.target.result;
      const gImg = document.getElementById('fashnGarmentImg');
      if (gImg) gImg.src = fashnVtonState.garmentImage;
    };
    reader.readAsDataURL(file);
  }

  function setFashnCategory(val, btn) {
    fashnVtonState.category = val || 'tops';
    _syncFashnPillGroup('fashnCatGroup', fashnVtonState.category);
  }

  function setFashnPhotoType(val, btn) {
    fashnVtonState.garmentPhotoType = val || 'flat-lay';
    _syncFashnPillGroup('fashnPhotoTypeGroup', fashnVtonState.garmentPhotoType);
  }

  function setFashnSteps(steps, btn) {
    fashnVtonState.numTimesteps = Number(steps) || 30;
    _syncFashnPillGroup('fashnStepsGroup', fashnVtonState.numTimesteps);
  }

  function updateFashnCompareSlider(val) {
    const pct = Math.max(0, Math.min(100, Number(val)));
    const afterImg = document.getElementById('fashnAfterImg');
    const divider = document.getElementById('fashnCompareDivider');
    if (afterImg) afterImg.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
    if (divider) divider.style.left = `${pct}%`;
  }

  async function runFashnVtonTryOn() {
    if (fashnVtonState.isRunning) return;
    const client = getFashnClient();
    if (!client) {
      showToast('FASHN VTON client module is still loading...');
      return;
    }
    if (!fashnVtonState.personImage) {
      captureMannequinForFashn();
    }
    if (!fashnVtonState.personImage || !fashnVtonState.garmentImage) {
      showToast('Please select both a Person photo and a Garment image.');
      return;
    }

    const runBtn = document.getElementById('btnRunFashnVton');
    const loadingBox = document.getElementById('fashnLoadingBox');
    const resultSec = document.getElementById('fashnResultSection');
    const segFreeCheck = document.getElementById('fashnSegFreeCheck');

    fashnVtonState.isRunning = true;
    if (runBtn) {
      runBtn.disabled = true;
      runBtn.textContent = 'Running FASHN VTON v1.5...';
    }
    if (loadingBox) loadingBox.classList.remove('hidden');
    if (resultSec) resultSec.classList.add('hidden');

    try {
      const res = await client.runTryOn({
        personImage: fashnVtonState.personImage,
        garmentImage: fashnVtonState.garmentImage,
        category: fashnVtonState.category,
        subcategory: fashnVtonState.subcategory,
        garmentPhotoType: fashnVtonState.garmentPhotoType,
        imageContext: fashnVtonState.imageContext,
        numTimesteps: fashnVtonState.numTimesteps,
        segmentationFree: segFreeCheck ? segFreeCheck.checked : true
      });

      const payload = res && res.data ? res.data : res;
      if (res && res.success && payload && payload.image) {
        fashnVtonState.resultImage = payload.image;
        const beforeEl = document.getElementById('fashnBeforeImg');
        const afterEl = document.getElementById('fashnAfterImg');
        const metaEl = document.getElementById('fashnResultMeta');
        const sliderEl = document.getElementById('fashnCompareSlider');
        if (beforeEl) beforeEl.src = fashnVtonState.personImage;
        if (afterEl) afterEl.src = payload.image;
        if (metaEl) metaEl.textContent = `${payload.provider} · ${((payload.elapsedMs || 0) / 1000).toFixed(1)}s`;
        if (sliderEl) sliderEl.value = 100;
        updateFashnCompareSlider(100);
        if (resultSec) resultSec.classList.remove('hidden');
        showToast('✨ FASHN VTON v1.5 Try-On Complete!');
      } else {
        showToast(res?.error || 'Try-On failed. Ensure Woobi backend is running.');
      }
    } catch (err) {
      showToast(`Try-On error: ${err.message}`);
    } finally {
      fashnVtonState.isRunning = false;
      if (loadingBox) loadingBox.classList.add('hidden');
      if (runBtn) {
        runBtn.disabled = false;
        runBtn.textContent = '✨ Generate Photorealistic Try-On';
      }
    }
  }

  function saveFashnResultToLooks() {
    if (!fashnVtonState.resultImage) return;
    if (typeof savedLooksManager !== 'undefined' && savedLooksManager.saveLook) {
      savedLooksManager.saveLook({
        name: `AI Try-On: ${fashnVtonState.garmentName || 'Look'}`,
        top: fashnVtonState.category === 'tops' ? fashnVtonState.garmentName : undefined,
        bottom: fashnVtonState.category === 'bottoms' ? fashnVtonState.garmentName : undefined,
        previewImage: fashnVtonState.resultImage,
        engine: 'fashn-vton-1.5'
      });
    }
    showToast('💾 Saved AI Try-On look to your Lookbook!');
  }

  function downloadFashnResult() {
    if (!fashnVtonState.resultImage) return;
    const a = document.createElement('a');
    a.href = fashnVtonState.resultImage;
    a.download = `woobi-fashn-v15-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  // Expose public API to window for inline HTML onclick handlers
  const appExports = {
    prepareVirtualStudio,
    goToScreen,
    setTodayCanvasMode,
    cycleLook,
    setTodayOccasion,
    openSwapScreen,
    renderSwapGrid,
    selectSwapOption,
    confirmSwap,
    markAsWorn,
    saveForLater,
    toggleBookmarkCurrent,
    toggleStyleChoice,
    handleCreateAccount,
    saveStylePreferencesAndContinue,
    simulateUpload,
    saveReviewedItem,
    filterWardrobeCategory,
    filterWardrobeGrid,
    wearFullOutfit,
    previewFullOutfit,
    isShirt,
    isPant,
    isShoe,
    isAccessory,
    getItemCategoryMeta,
    getFullOutfitCombinations,
    selectPlan,
    activatePremium,
    openStyleHint,
    selectSubscriptionPlan,
    openUpgradeConfirmation,
    closeUpgradeConfirmation,
    confirmPlanPreference,
    setBillingCycle,
    openLegalModal,
    toggleFaq,
    updateSubscriptionUI,
    switchPlanView,
    scrollPlanCard: switchPlanView,
    saveReminderPreferences,
    updateProfileScreenData,
    exportWardrobe,
    exportUserData,
    saveProfile,
    updatePrivacyConsent,
    clearSavedLooksCache,
    clearAvatarPreferencesCache,
    signOut,
    setAppTheme,
    setStudioTheme,
    setStudioLighting,
    toggleHighContrast,
    resetAppearance,
    setPerformancePreset,
    toggleShadowQuality,
    toggleReflectionQuality,
    toggleIdleAnimations,
    resetPerformance,
    requestNotificationPermission,
    getSettingsManager,
    deleteAccount,
    showHelpSupport,
    rotateCropImage,
    setAspectRatio,
    setAvailability,
    selectFeedbackOption,
    retryUpload,
    tryReconnect,
    confirmDeleteAccount,

    // AI Stylist API
    switchStylistTab,
    sendSerenChatMessage,
    handleSerenChatSubmit,
    selectStylistOption,
    generateStylistOutfit,
    regenerateAIOutfit,
    cycleStylistOption,
    confirmStylistOutfit,
    resetStylistQuestionnaire,
    setStylistViewMode,

    // Custom Builder API
    setBuilderTab,
    selectBuilderItem,
    resetBuilderSelections,
    previewCustomOutfitOnModel,
    confirmCustomOutfit,
    backToBuilderSelection,


    // Wardrobe Condition & Fit API
    toggleItemCondition,
    openConditionModal,
    closeConditionModal,
    selectModalCondition,
    selectModalFit,
    saveModalConditionChanges,
    deleteCurrentModalGarment,

    // FASHN VTON v1.5 Photorealistic AI Try-On API
    openFashnTryOnModal,
    openModalGarmentInFashn,
    closeFashnTryOnModal,
    captureMannequinForFashn,
    handleFashnPersonFile,
    handleFashnGarmentFile,
    setFashnCategory,
    setFashnPhotoType,
    setFashnSteps,
    updateFashnCompareSlider,
    runFashnVtonTryOn,
    saveFashnResultToLooks,
    downloadFashnResult,

    // Community Looks & Fit-Check Feed API
    renderCommunityFeed,
    filterCommunityTab,
    likeCommunityPost,
    saveCommunityPost,
    openShareFitModal,
    closeShareFitModal,
    submitCommunityPost,

    // Fashion Categories & Taxonomy Exploration API
    switchExploreCat,
    renderExploreSubcats,
    selectExploreSubcat,
    onExploreSearch,
    renderExploreGrid,
    tryOnExploreItem,
    addExploreItemToWardrobe,

    // Sérén 3D Virtual Studio API
    initVirtualStudio,
    openStudioWardrobe,
    renderSerenGarments,
    serenFilterCat,
    serenToggleWardrobe,
    filterStudioWardrobeCategory,
    wardrobeEquipById,
    serenToggleDailyLooks,
    openDailyRecommendation,
    exitDailyRecommendation,
    selectRecommendationDate,
    renderDailyRecommendationCard,
    tryOnRecommendedOutfit,
    tryOnSpecificOutfit,
    likeRecommendedOutfit,
    saveRecommendedOutfit,
    openCustomBuilderWithOutfit,
    openChangeGarmentModal,
    closeChangeGarmentModal,
    selectReplacementGarment,
    serenWearGarment,
    serenOpenStylingReview,
    serenOpenReview: serenOpenStylingReview,
    serenCloseReview,
    serenApplySuggestion,
    serenSaveCurrentLook,
    serenSaveLook: serenSaveCurrentLook,
    serenCenterAction,
    serenQuickAction: serenCenterAction,
    serenCycleLooks: () => serenToggleDailyLooks(true),
    setStudioCamera,
    onStudioCameraChanged,
    serenInteract,
    serenOpenVanity,
    serenCloseVanity,
    serenSwitchVanityTab,
    serenSetModelType,
    toggleMannequinDropdown,
    selectMannequin,
    openUserFaceModal,
    closeUserFaceModal,
    toggleUserFaceCamera,
    startUserFaceCamera,
    captureUserFaceFromCamera,
    stopUserFaceCamera,
    triggerUserFaceGallery,
    updateUserFaceIntensity,
    toggleUserFaceFlipY,
    toggleUserFaceFlipX,
    toggleUserFaceHair,
    updateUserFaceOffsetY,
    updateUserFaceOffsetX,
    updateUserFaceScale,
    handleUserFaceFile,
    applyUserFaceToMannequin,
    resetUserFace,
    toggleAtmosphereDropdown,
    selectStudioAtmosphere,
    setMannequinGender,
    serenSetGender,
    serenQuickSwitchGender,
    serenSetAnatomy,
    serenSyncAnatomyPanel,
    serenUpdateTesterPills,
    toggleTestingDock,
    setStudioMannequinAngle,
    resetMannequinToStandards,
    resetToNormalBodyShape,
    resetStudioView,
    resetToPerfectModelAvatar,
    serenSetSkinTone,
    serenSetHairStyle,
    serenSetHairColor,
    serenSetProportions,
    serenSetBodyFat,
    serenSetWaistDefinition,
    serenToggleAccessory,
    serenSaveAvatarCustomization,
    serenHandlePhotoUpload,
    serenApplyPhotoMatch,
    updateSerenGreeting,

    // Daily Outfit-Upload Streak, Camera, Memories & Circular Calendar API
    handleStreakIconClick,
    openStreakModal,
    closeStreakModal,
    prevCalendarMonth,
    nextCalendarMonth,
    renderStreakCalendar,
    seedStreakJun21ToToday: () => {
      const eng = getStreakEngine();
      if (eng && typeof eng.seedStreakJun21ToToday === 'function') {
        eng.seedStreakJun21ToToday();
      }
      renderStreakCalendar();
      updateStreakUI();
    },
    openCameraModal,
    closeCameraModal,
    captureCameraSnapshot,
    triggerFileInputClick,
    handleCameraFileSelected: handleOutfitPhotoSelected,
    loadSampleOutfitLook,
    confirmCapturedOutfit,
    retakeCameraPhoto,
    downloadCapturedPhoto,
    saveCapturedPhoto: downloadCapturedPhoto,
    shareCapturedPhoto,
    downloadPhoto,
    savePhotoToGallery,
    saveDetailPhotoToGallery,
    shareDetailPhoto,
    sharePhoto,
    openPhotoExportModal,
    closeExportModal,
    downloadExportPhoto,
    shareExportPhoto,
    getActiveDetailMemoryId,
    openMemoriesModal,
    closeMemoriesModal,
    openMemoryDetail,
    closeMemoryDetailModal,
    triggerOutfitPhotoUpload,
    handleOutfitPhotoSelected,
    openPhotoConfirmModal,
    closePhotoConfirmModal,
    confirmOutfitPhotoUpload,
    showMissedStreakModal,
    closeMissedStreakModal,
    restoreMonthlyStreak,
    startNewStreak,
    dismissReminderBanner,
    devSimulateUpload,
    devSimulateTwoHoursLeft,
    devSimulateStreakBreak,
    devToggleRestoreToken,
    devResetStreak,
    resetTestData,
    toggleTestUserMode,
    loadTestUserStreak136: () => {
      const eng = getStreakEngine();
      if (eng && typeof eng.loadTestUserStreak136 === 'function') {
        eng.loadTestUserStreak136();
      }
      renderStreakCalendar();
      updateStreakUI();
    },
    switchToRealUser: (id) => {
      const eng = getStreakEngine();
      if (eng && typeof eng.switchToRealUser === 'function') {
        eng.switchToRealUser(id);
      }
      renderStreakCalendar();
      updateStreakUI();
    },

    // Clothing Capture & Silhouette Digitization API
    openClothingCaptureMenu,
    closeClothingCaptureMenu,
    openClothingCamera,
    closeClothingCamera,
    switchClothingCategory,
    updateClothingCameraBadges,
    setClothingCaptureSide,
    proceedToBackSideCapture,
    captureClothingSnapshot,
    retakeClothingPhoto,
    confirmClothingPhoto,
    flipClothingCamera,
    triggerClothingFileInput,
    handleClothingFileSelected,
    editGarmentAi,
    removeGarmentAiColour,
    addGarmentAiColour,
    applyGarmentAiSlot,
    setGarmentAiBackground,
    isAiTryOnEnabled,
    openOpenSourceNotices,
    closeOpenSourceNotices,
    showOpenSourceLicenceText,
    loadSampleClothingPhoto,
    startClothingFoldAssistant,
    stopClothingFoldAssistant,
    checkViewfinderFoldAndAlignment,
    openClothingReview,
    closeClothingReview,
    renderClothingReviewGrid,
    removeClothingPhoto,
    openClothingLightbox,
    closeClothingLightbox,
    saveCapturedClothingToWardrobe,
    loadPersistedCapturedWardrobe,

    // Interactive Weekly Calendar & Outfit Planner API
    renderWeeklyCalendar,
    selectPlannerDate,
    plannerChangeWeek,
    plannerJumpToToday,
    weeklyPlannerGoBack,
    openWeeklyPlanner,
    openPlannerOutfitModal,
    closePlannerOutfitModal,
    filterPlannerOutfits,
    assignPlannerOutfit,
    removePlannerOutfit,

    // Masterpiece Interactive Wardrobe API
    wardrobeOpenZoom,
    wardrobeCloseZoom,
    deleteWardrobeItem,
    confirmDeleteCurrentWardrobeItem,
    wardrobeStartDrag,
    wardrobeQuickEquip,
    wardrobeViewOnStudio,
    wardrobeEquipToMannequin,
    wardrobeEquipById,
    wardrobeEquipAndShowStudio,
    toggleItemCondition,

    // 3D Studio Direct Wardrobe Drag API
    start3DGarmentDrag,
    equip3DGarmentToMannequin,

    // =========================================================================
    // WOOBI AI DIGITAL WARDROBE ENGINE & INTERACTIVE GARMENT EXTRACTOR
    // =========================================================================
    openAiGarmentExtractorModal,
    closeAiGarmentExtractorModal,
    switchExtractorPreset,
    handleExtractorCustomUpload,
    handleGarmentExtractorTap,
    saveExtractedGarmentToWardrobe,
    saveAndEquipExtractedGarment,
    decomposeAllGarmentsFromPhoto,
    saveAllDecomposedGarments,

    // Auth & Onboarding Flow API
    submitSignIn,
    enterWoobi,

    // Mannequin Body Part Quick-Picker API
    openBodyPartWardrobeCard,
    selectQuickPickerGarment,
    closeMannequinQuickPicker,
    handlePickerBackdropClick,
    pickerGoNext,
    pickerGoPrev,
    toggleWearCurrentHeroItem,
    pickerScrollPrev,
    pickerScrollNext,
    togglePickerFilter,
    togglePickerSearch,
    filterPickerItems,
    togglePickerAutoSwipe,
    startPickerAutoSwipe,
    stopPickerAutoSwipe,

    // Hardware Back & Two-Way Call Exit Slider API
    handleHardwareBack,
    showExitCallModal,
    dismissExitCallModal,
    exitAppConfirmed,

    // Hunyuan3D-2.1 & OpenTryOn Resilient AI API
    getHunyuan3DClient,
    getOpenTryOnClient,
    generateHunyuan3DGarment,
    invokeOpenTryOn
  };

  window.app = Object.assign(window.app || {}, appExports);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
