import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const paths = [
  "/",
  "/learning-system.html",
  "/learning-library.html",
  "/level-1-engineering-foundations.html",
  "/level-8-research-professional-practice.html",
  "/electrical-engineering-learning-path.html",
  "/electronics-engineering-learning-path.html",
  "/mechanical-engineering-learning-path.html",
  "/industrial-automation.html",
  "/maintenance-reliability.html",
  "/design-simulation.html",
  "/safety-practice.html",
  "/contact.html",
  "/dol-motor-starter-project.html",
  "/hydraulic-pneumatic-power-transmission.html",
  "/manufacturing-processes-workshop-engineering.html",
  "/refrigeration-air-conditioning-vapour-compression.html",
  "/steam-gas-turbines-energy-conversion.html",
  "/engineering-calculus-electromechanical.html",
  "/electrical-power-systems-protection.html",
  "/advanced-electrical-circuit-analysis.html",
  "/finite-element-analysis-structural-simulation.html",
  "/engineering-design-optimisation-sensitivity.html",
  "/industrial-safety-risk-assessment-permit-to-work.html",
  "/engineering-visual-media-studio.html",
  "/advanced-engineering-assessment.html",
  "/three-phase-transformers.html"
];
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  page.on("pageerror", error => failures.push("Browser JavaScript error on " + page.url() + ": " + error.message));
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });

  for (const path of paths) {
    for (const width of [360, 390, 768, 1280]) {
      await page.evaluate(() => localStorage.removeItem("eme-language"));
      await page.setViewportSize({ width, height: 900 });
      const response = await page.goto(base + path, { waitUntil: "domcontentloaded" });
      if (!response || !response.ok()) {
        failures.push(path + " did not load at viewport " + width);
        continue;
      }
      await page.waitForTimeout(100);
      const layout = await page.evaluate(() => ({
        width: window.innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        bodyWidth: document.body.scrollWidth
      }));
      if (layout.documentWidth > layout.width + 2 || layout.bodyWidth > layout.width + 2) {
        const offenders = await page.evaluate(() => Array.from(document.querySelectorAll("body *")).map(el => {
          const rect = el.getBoundingClientRect();
          return { tag: el.tagName, id: el.id, className: typeof el.className === "string" ? el.className : "", left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth };
        }).filter(item => item.right > window.innerWidth + 1 || item.left < -1).sort((a,b) => b.right - a.right).slice(0,12));
        failures.push(path + " horizontal overflow at " + width + "px: " + JSON.stringify(layout) + " offenders=" + JSON.stringify(offenders));
      }
      if (path === "/") {
        const logoWidth = await page.locator("header .brand-mark").evaluate(el => el.getBoundingClientRect().width);
        const maxLogoWidth = width <= 380 ? 40 : (width <= 700 ? 44 : 48);
        if (logoWidth > maxLogoWidth + 1) failures.push("Homepage logo exceeds compact standard at " + width + "px: " + logoWidth);
      }
    }
  }

  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  const menu = page.locator("#menuToggle");
  if (await menu.count()) {
    await menu.click();
    if (await menu.getAttribute("aria-expanded") !== "true") failures.push("Homepage mobile menu did not open accessibly");
    await page.keyboard.press("Escape");
    if (await menu.getAttribute("aria-expanded") !== "false") failures.push("Homepage mobile menu did not close on Escape");
  }

  await page.evaluate(() => { localStorage.removeItem("eme-language"); localStorage.removeItem("eme-learning-progress-v1"); });
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(base + "/learning-system.html", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(150);
  const lessonCount = await page.locator("#lessonGrid .system-card").count();
  if (lessonCount < 30) failures.push("Learning system did not render its lesson registry; found " + lessonCount + " cards");
  const firstProgressButton = page.locator("#lessonGrid button[data-progress-toggle]").first();
  if (await firstProgressButton.count()) {
    await firstProgressButton.click();
    if (await firstProgressButton.getAttribute("aria-pressed") !== "true") failures.push("Learning progress button did not mark a resource complete");
    const progressAfterClick = await page.locator("#learningProgress").innerText();
    if (!/1 of 58 resources completed/.test(progressAfterClick)) failures.push("Learning progress summary did not update after completion");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForTimeout(100);
    if (await page.locator("#lessonGrid button[data-progress-toggle]").first().getAttribute("aria-pressed") !== "true") failures.push("Learning progress did not persist after reload");
    if (!/1 of 58 resources completed/.test(await page.locator("#learningProgress").innerText())) failures.push("Persisted learning progress summary is incorrect");
    await page.locator("#clearLearningProgress").click();
    if (!/0 of 58 resources completed/.test(await page.locator("#learningProgress").innerText())) failures.push("Learning progress reset did not clear completed resources");
  } else failures.push("Learning progress controls were not rendered");
  const systemLanguage = page.locator("#systemLanguageToggle");
  const checkpointCorrect = ["1","1","1","2","1","1","1","2"];
  for (let i = 0; i < checkpointCorrect.length; i++) {
    await page.locator('#learningCheckpoint input[name="checkpoint-' + i + '"][value="' + checkpointCorrect[i] + '"]').check();
  }
  await page.locator("#gradeLearningCheckpoint").click();
  if (!(await page.locator("#learningCheckpointResult").innerText()).includes("8 / 8")) failures.push("Engineering self-assessment did not grade all correct answers");
  if (await systemLanguage.count()) {
    await systemLanguage.click();
    if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Learning-system language toggle failed");
    const firstOromoTitle = await page.locator("#lessonGrid .system-card h3").first().textContent();
    if (!firstOromoTitle || !firstOromoTitle.includes("Bu'uura")) failures.push("Learning-system lesson cards did not translate into Afaan Oromoo");
    const oromoCheckpointTitle = await page.locator("#learningCheckpoint h3").textContent();
    if (!oromoCheckpointTitle || !oromoCheckpointTitle.includes("Madaallii")) failures.push("Learning self-assessment heading did not translate into Afaan Oromoo");
    await page.locator("#systemSearch").fill("mootara");
    if (await page.locator("#lessonGrid .system-card").count() === 0) failures.push("Learning-system Oromo search did not find translated motor resources");
    await systemLanguage.click();
  } else failures.push("Learning-system language control missing");
  await page.locator("#systemSearch").fill("motor");
  if (await page.locator("#lessonGrid .system-card").count() === 0) failures.push("Learning-system search did not find motor resources");

  await page.evaluate(() => localStorage.removeItem("eme-language"));
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(base + "/learning-system.html", { waitUntil: "domcontentloaded" });
  const systemMenuMobile = page.locator("#systemMenuToggle");
  if (await systemMenuMobile.count()) {
    await systemMenuMobile.click();
    if (await systemMenuMobile.getAttribute("aria-expanded") !== "true") failures.push("Learning-system mobile navigation did not open");
    if (!(await page.locator("#systemNavigation").isVisible())) failures.push("Learning-system mobile navigation remains hidden after opening");
  } else failures.push("Learning-system mobile menu button missing");

  await page.evaluate(() => localStorage.removeItem("eme-language"));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(base + "/level-1-engineering-foundations.html", { waitUntil: "domcontentloaded" });
  const curriculumToggle = page.locator("[data-curriculum-language-toggle]");
  if (await curriculumToggle.count()) {
    await curriculumToggle.click();
    const state = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      oromoVisible: !document.querySelector(".curriculum-om").hidden,
      englishHidden: document.querySelector(".curriculum-english").hidden
    }));
    if (state.lang !== "om" || !state.oromoVisible || !state.englishHidden) failures.push("Curriculum Afaan Oromoo toggle failed");
  } else failures.push("Curriculum language switcher missing");

  await page.evaluate(() => localStorage.removeItem("eme-language"));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(base + "/hydraulic-pneumatic-power-transmission.html", { waitUntil: "domcontentloaded" });
  const hydraulicLanguage = page.locator("[data-curriculum-language-toggle]");
  if (await hydraulicLanguage.count()) {
    await hydraulicLanguage.click();
    if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Hydraulic lesson Afaan Oromoo summary toggle failed");
  } else failures.push("Hydraulic lesson language control missing");

  await page.evaluate(() => localStorage.removeItem("eme-language"));
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.evaluate(() => localStorage.removeItem("eme-language"));
  await page.goto(base + "/mechanical-brakes-clutches-design.html", { waitUntil: "domcontentloaded" });
  const brakesLanguage = page.locator("#language-toggle");
  if (await brakesLanguage.count() !== 1) {
    failures.push("Brakes-and-clutches language switcher is missing");
  } else {
    await brakesLanguage.click();
    const brakesOromoState = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      englishHidden: document.querySelector("#english-version").hidden,
      oromoVisible: !document.querySelector("#oromo-version").hidden,
      heroVisible: !document.querySelector("#oromo-hero").hidden
    }));
    if (brakesOromoState.lang !== "om" || !brakesOromoState.englishHidden || !brakesOromoState.oromoVisible || !brakesOromoState.heroVisible) {
      failures.push("Brakes-and-clutches Afaan Oromoo switch did not expose the Oromo lesson");
    }
    await page.reload({ waitUntil: "domcontentloaded" });
    if (await page.locator("html").getAttribute("lang") !== "om" || await page.locator("#oromo-version").isHidden()) {
      failures.push("Brakes-and-clutches Oromo language preference did not persist after reload");
    }
    await page.locator("#language-toggle").click();
    if (await page.locator("html").getAttribute("lang") !== "en" || await page.locator("#english-version").isHidden()) {
      failures.push("Brakes-and-clutches language switch did not return to English");
    }
  }

  await page.goto(base + "/electrical-engineering-learning-path.html", { waitUntil: "domcontentloaded" });
  const siteToggle = page.locator("[data-site-language-toggle], #language");
  if (await siteToggle.count()) {
    await siteToggle.click();
    if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Electrical learning-path language toggle failed");
  } else failures.push("Electrical learning-path language button missing");
  await page.evaluate(() => localStorage.removeItem("eme-language"));
  await page.goto(base + "/electronics-engineering-learning-path.html", { waitUntil: "domcontentloaded" });
  const electronicsPathToggle = page.locator("[data-site-language-toggle]");
  if (await electronicsPathToggle.count() !== 1) {
    failures.push("Electronics learning-path language button missing or duplicated");
  } else {
    if (await page.locator("html").getAttribute("lang") !== "en" ||
        !(await page.locator("h1").innerText()).includes("Electronics Engineering Learning Path")) {
      failures.push("Electronics learning path did not default to English");
    }
    await electronicsPathToggle.click();
    if (await page.locator("html").getAttribute("lang") !== "om" ||
        !(await page.locator("h1").innerText()).includes("Karaa Barnoota Injinariingii Elektirooniksii")) {
      failures.push("Electronics learning path did not switch to Afaan Oromoo");
    }
    await page.reload({ waitUntil: "domcontentloaded" });
    if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Electronics learning-path language preference did not persist");
    await electronicsPathToggle.click();
    if (await page.locator("html").getAttribute("lang") !== "en") failures.push("Electronics learning path did not switch back to English");
  }


  await page.evaluate(() => localStorage.removeItem("eme-language"));
  await page.goto(base + "/learning-library.html", { waitUntil: "domcontentloaded" });
  const electronicsFilter = page.locator('[data-discipline-filter="electronics"]');
  if (await electronicsFilter.count() !== 1) {
    failures.push("Learning Library Electronics discipline filter is missing or duplicated");
  } else {
    await electronicsFilter.click();
    const electronicsPathCard = page.locator('a[href="electronics-engineering-learning-path.html"]');
    if (!(await electronicsPathCard.isVisible())) failures.push("Learning Library Electronics filter did not show the Electronics learning path");
    if (await page.locator('[data-discipline-filter="electronics"]').getAttribute("aria-pressed") !== "true") {
      failures.push("Learning Library Electronics filter did not expose its selected state");
    }
  }

  await page.goto(base + "/", { waitUntil: "domcontentloaded" });
  const noJsContext = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  const noJsPage = await noJsContext.newPage();
  const noJsResponse = await noJsPage.goto(base + "/", { waitUntil: "domcontentloaded" });
  if (!noJsResponse || !noJsResponse.ok()) failures.push("Homepage did not load without JavaScript");
  if (await noJsPage.locator("#lessonGrid .lesson-card").count() !== 6 ||
      !(await noJsPage.locator("#lessonGrid").isVisible())) {
    failures.push("Homepage featured lessons must be present and visible in the static HTML without JavaScript");
  }
  await noJsContext.close();
  const homepageLessonCards = page.locator("#lessonGrid .lesson-card");
  if (await homepageLessonCards.count() !== 6) failures.push("Homepage must show six static featured lesson cards; found " + await homepageLessonCards.count());
  if (!(await page.locator("#lessonGrid").isVisible()) || !(await page.locator(".search-area").isVisible()) || !(await page.locator(".topic-filters").isVisible())) {
    failures.push("Homepage lesson cards, search and subject filters must be visible without JavaScript-generated content");
  }
  for (const href of ["motors-basics.html","three-phase-transformers.html","electrical-power-energy.html","pumps-compressors-fluid-systems.html","plc-conveyor-automation-design.html","bearings-guide.html"]) {
    if (await page.locator('#lessonGrid .lesson-card a[href="' + href + '"]').count() !== 1) failures.push("Homepage featured lesson is missing or duplicated: " + href);
  }
  await page.locator('.topic-filter[data-filter="mechanical"]').click();
  if (await page.locator("#lessonGrid .lesson-card:visible").count() !== 1) failures.push("Homepage Mechanical filter did not isolate the mechanical featured lesson");
  await page.locator('.topic-filter[data-filter="all"]').click();
  await page.locator("#lessonSearch").fill("transformer");
  if (await page.locator("#lessonGrid .lesson-card:visible").count() !== 1 || !(await page.locator("#lessonGrid .lesson-card:visible h3").innerText()).includes("Transformers")) {
    failures.push("Homepage lesson search did not find the transformer lesson");
  }
  await page.locator("#clearLessonSearch").click();
  await page.locator("#language").click();
  if (await page.locator("html").getAttribute("lang") !== "om" ||
      !(await page.locator('#lessonGrid .lesson-card a[href="motors-basics.html"]').innerText()).includes("bani")) {
    failures.push("Homepage featured lesson cards did not translate into Afaan Oromoo");
  }
  await page.locator("#language").click();
  if (await page.locator("html").getAttribute("lang") !== "en") failures.push("Homepage featured lesson language did not return to English");
  const homepageLanguageButtons = await page.locator("header button").filter({ hasText: /Afaan Oromoo|English/i }).count();
  if (homepageLanguageButtons !== 1) failures.push("Homepage should show exactly one language switcher, found " + homepageLanguageButtons);
  await page.evaluate(() => localStorage.removeItem("eme-language"));
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(base + "/learning-library.html", { waitUntil: "domcontentloaded" });
  const libraryNav = page.locator("header nav[aria-label='Main navigation']");
  for (const href of ["index.html", "learning-hub.html", "projects.html", "index.html#resources", "about.html", "contact.html", "privacy.html"]) {
    if (await libraryNav.locator("a[href='" + href + "']").count() !== 1) failures.push("Learning Library navigation is missing or duplicates " + href);
  }
  const libraryLanguage = page.locator("#languageToggle");
  if (await libraryLanguage.count() !== 1) failures.push("Learning Library should have exactly one language switcher");
  else {
    await libraryLanguage.click();
    if (await page.locator("html").getAttribute("lang") !== "om" || !(await libraryNav.locator(".om").first().isVisible())) failures.push("Learning Library navigation did not switch to Afaan Oromoo");
    await libraryLanguage.click();
    if (await page.locator("html").getAttribute("lang") !== "en" || !(await libraryNav.locator(".en").first().isVisible())) failures.push("Learning Library navigation did not switch back to English");
  }


  const bilingualSummaryPages = [
    "level-1-engineering-foundations.html","level-2-advanced-electrical-engineering.html","level-3-advanced-mechanical-engineering.html","level-4-electronics-instrumentation-control.html","level-5-industrial-automation-robotics-embedded.html","level-6-electromechanical-design-simulation.html","level-7-maintenance-reliability.html","level-8-research-professional-practice.html",
    "engineering-calculus-electromechanical.html","linear-algebra-complex-numbers-engineering.html","numerical-methods-engineering-computation.html","engineering-statistics-measurement-uncertainty.html",
    "engineering-mechanics-materials-foundations.html","thermodynamics-heat-transfer-foundations.html","advanced-electrical-circuit-analysis.html","electrical-power-systems-protection.html",
    "refrigeration-air-conditioning-vapour-compression.html","steam-gas-turbines-energy-conversion.html","industrial-instrumentation-sensors.html","control-systems-modelling-pid.html",
    "plc-conveyor-automation-design.html","industrial-robotics-kinematics.html","embedded-systems-microcontrollers.html","industrial-communication-networks.html",
    "cad-engineering-drawings-gdt.html","finite-element-analysis-structural-simulation.html","digital-twins-model-based-systems-engineering.html","reliability-engineering-fmea-root-cause-analysis.html",
    "engineering-research-methodology-experimental-design.html","industrial-condition-monitoring-predictive-maintenance.html","industrial-asset-management-lifecycle-engineering.html","engineering-design-methodology-requirements.html",
    "industrial-maintenance-engineering-work-management.html","professional-engineering-practice-ethics-standards.html","advanced-electromechanical-research-capstone.html","engineering-innovation-product-development.html",
    "electromechanical-system-modelling-cosimulation.html","thermal-engineering-simulation-heat-transfer.html","computational-fluid-dynamics-electromechanical.html","electromagnetic-field-simulation-machines.html",
    "engineering-design-optimisation-sensitivity.html","industrial-safety-risk-assessment-permit-to-work.html","advanced-engineering-mechanics-dynamics-vibration.html",
    "hydraulic-pneumatic-power-transmission.html","manufacturing-processes-workshop-engineering.html","dol-motor-starter-project.html"
  ];
  const level1DiagramCounts = {
    "level-1-engineering-foundations.html": 1,
    "engineering-calculus-electromechanical.html": 1,
    "linear-algebra-complex-numbers-engineering.html": 1,
    "numerical-methods-engineering-computation.html": 1,
    "engineering-statistics-measurement-uncertainty.html": 1,
    "engineering-mechanics-materials-foundations.html": 2,
    "thermodynamics-heat-transfer-foundations.html": 1
  };
  const level7DiagramCounts = {
    "level-7-maintenance-reliability.html": 1,
    "industrial-maintenance-engineering-work-management.html": 1,
    "reliability-engineering-fmea-root-cause-analysis.html": 3,
    "industrial-asset-management-lifecycle-engineering.html": 2,
    "industrial-safety-risk-assessment-permit-to-work.html": 1
  };
  const level8VisualPages = new Set([
    "level-8-research-professional-practice.html",
    "engineering-research-methodology-experimental-design.html",
    "engineering-innovation-product-development.html",
    "professional-engineering-practice-ethics-standards.html",
    "advanced-electromechanical-research-capstone.html"
  ]);
  for (const file of bilingualSummaryPages) {
    await page.evaluate(() => localStorage.removeItem("eme-language"));
    await page.goto(base + "/" + file, { waitUntil: "domcontentloaded" });
    const translatedLayout = await page.evaluate(() => ({ width: window.innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (translatedLayout.documentWidth > translatedLayout.width + 2) failures.push(file + " has horizontal overflow at mobile width");
    await page.setViewportSize({ width: 1280, height: 900 });
    const curriculumToggle = page.locator("[data-curriculum-language-toggle]");
    const localToggle = page.locator("#languageBtn, #languageToggle, [data-site-language-toggle]");
    const toggle = await curriculumToggle.count() ? curriculumToggle : localToggle;
    const visibleLanguageButtons = await page.locator("header button").filter({ hasText: /Afaan Oromoo|Afaan Oromo|English/i }).count();
    if (visibleLanguageButtons > 1) failures.push(file + " has duplicate header language controls");
    if (await toggle.count() !== 1) {
      failures.push(file + " should have exactly one language switcher; found " + await toggle.count());
      continue;
    }
    await toggle.click();
    const visible = await page.evaluate(() => document.documentElement.lang === "om" &&
      (document.querySelector(".curriculum-om") ? !document.querySelector(".curriculum-om").hidden :
       Array.from(document.querySelectorAll(".om")).some(el => !el.hidden)));
    if (!visible) failures.push(file + " did not reveal Afaan Oromoo content");
    if (Object.prototype.hasOwnProperty.call(level1DiagramCounts, file)) {
      const diagrams = page.locator(".curriculum-om svg[role='img'][aria-labelledby]");
      if (await diagrams.count() < level1DiagramCounts[file]) failures.push(file + " Oromo accessible diagram count is below the required minimum");
    }
    if (file === "level-1-engineering-foundations.html") {
      for (const href of [
        "engineering-calculus-electromechanical.html",
        "linear-algebra-complex-numbers-engineering.html",
        "numerical-methods-engineering-computation.html",
        "engineering-statistics-measurement-uncertainty.html",
        "engineering-mechanics-materials-foundations.html",
        "thermodynamics-heat-transfer-foundations.html"
      ]) {
        if (await page.locator(".curriculum-om a[href='" + href + "']").count() !== 1) failures.push(file + " Oromo section is missing lesson link " + href);
      }
    }
    if (Object.prototype.hasOwnProperty.call(level7DiagramCounts, file)) {
      const diagrams = page.locator(".curriculum-om svg[role='img'][aria-labelledby]");
      if (await diagrams.count() < level7DiagramCounts[file]) failures.push(file + " Oromo accessible diagram count is below the required minimum");
    }
    if (file === "level-7-maintenance-reliability.html") {
      for (const href of [
        "industrial-maintenance-engineering-work-management.html",
        "reliability-engineering-fmea-root-cause-analysis.html",
        "industrial-condition-monitoring-predictive-maintenance.html",
        "industrial-asset-management-lifecycle-engineering.html",
        "industrial-safety-risk-assessment-permit-to-work.html"
      ]) {
        if (await page.locator(".curriculum-om a[href='" + href + "']").count() !== 1) failures.push(file + " Oromo section is missing lesson link " + href);
      }
    }
    if (level8VisualPages.has(file)) {
      const diagrams = page.locator(".curriculum-om svg[role='img'][aria-labelledby]");
      if (await diagrams.count() < 1 || !(await diagrams.first().isVisible())) {
        failures.push(file + " Oromo engineering learning diagram is missing or hidden");
      }
    }
    if (file === "industrial-condition-monitoring-predictive-maintenance.html") {
      const localizedImage = page.locator(".curriculum-om img[src='images/maintenance-condition-monitoring-om.svg']");
      const imageResponse = await page.request.get(base + "/images/maintenance-condition-monitoring-om.svg");
      if (!imageResponse.ok()) {
        failures.push(file + " localized Oromo SVG returned HTTP " + imageResponse.status());
      }
      let imageState = null;
      if (await localizedImage.count() === 1 && await localizedImage.isVisible()) {
        await localizedImage.evaluate(el => { el.loading = "eager"; });
        await localizedImage.scrollIntoViewIfNeeded();
        try {
          await page.waitForFunction(() => {
            const image = document.querySelector(".curriculum-om img[src='images/maintenance-condition-monitoring-om.svg']");
            return image && image.complete && image.naturalWidth > 0;
          }, undefined, { timeout: 5000 });
        } catch {}
        imageState = await localizedImage.evaluate(el => ({
          complete: el.complete,
          naturalWidth: el.naturalWidth,
          currentSrc: el.currentSrc,
          loading: el.loading
        }));
      }
      if (!imageState || !imageState.complete || imageState.naturalWidth < 1) {
        failures.push(file + " localized Afaan Oromoo image did not load: " + JSON.stringify(imageState));
      }
      const runVibration = page.locator(".curriculum-om [data-vibration-run]");
      if (await runVibration.count() !== 1) failures.push(file + " Oromo vibration simulator control is missing");
      else {
        await runVibration.click();
        const waveform = page.locator(".curriculum-om [data-vibration-waveform] svg");
        const label = await waveform.getAttribute("aria-label");
        if (!label || !label.includes("Unwindowed")) failures.push(file + " Preview waveform is not labelled as the raw time-domain signal");
      }
    }
    if (file === "reliability-engineering-fmea-root-cause-analysis.html" &&
        await page.locator(".curriculum-om svg[role='img']").count() < 2) {
      failures.push(file + " Oromo series/parallel diagrams are missing");
    }
    if (file === "industrial-asset-management-lifecycle-engineering.html") {
      const lifecycle = page.locator(".curriculum-om svg[aria-labelledby='asset-lifecycle-om-title asset-lifecycle-om-desc']");
      if (await lifecycle.count() !== 1 || !(await lifecycle.isVisible())) failures.push(file + " Oromo lifecycle diagram is missing or hidden");
    }
    if (file === "industrial-safety-risk-assessment-permit-to-work.html") {
      const safetyOromo = await page.locator(".curriculum-om").innerText();
      if (!safetyOromo.includes("prove–test–prove") || !safetyOromo.includes("lock dhuunfaa isaa")) {
        failures.push(file + " Oromo LOTO guidance is missing instrument verification or personal-lock ownership");
      }
    }
  }

  const checks = [
    ["/electrical-engineering-learning-path.html", "[data-tool='three-phase-power'] [data-tool-result]", "5.54 kW"],
    ["/mechanical-engineering-learning-path.html", "[data-tool='shaft-power'] [data-tool-result]", "1.571 kW"],
    ["/design-simulation.html", "[data-tool='mesh-check'] [data-tool-result]", "2.40%"],
    ["/safety-practice.html", "[data-tool='risk-matrix'] [data-tool-result]", "9/25"],
    ["/industrial-automation.html", "[data-tool='plc-permissive'] [data-tool-result]", "RUN"]
  ];
  for (const [path, selector, expected] of checks) {
    await page.evaluate(() => localStorage.removeItem("eme-language"));
    await page.goto(base + path, { waitUntil: "domcontentloaded" });
    const output = await page.locator(selector).textContent();
    if (!output || !output.includes(expected)) failures.push(path + " interactive tool expected " + expected + " but returned " + output);
  }

  await page.evaluate(() => localStorage.removeItem("eme-language"));
  await page.goto(base + "/industrial-automation.html", { waitUntil: "domcontentloaded" });
  await page.locator("[data-tool='plc-permissive'] [data-input='guard']").uncheck();
  const plcStopped = await page.locator("[data-tool='plc-permissive'] [data-tool-result]").textContent();
  if (!plcStopped || !plcStopped.includes("guard is open")) failures.push("PLC permissive simulation did not stop when guard opened");

  await page.evaluate(() => localStorage.removeItem("eme-language"));
  await page.goto(base + "/industrial-automation.html", { waitUntil: "domcontentloaded" });
  await page.locator("#loopCurrent").fill("20");
  const scaledPressure = await page.locator("#scaledPressure").textContent();
  if (!scaledPressure || !scaledPressure.includes("10.00 bar")) failures.push("4–20 mA scaling model did not recalculate to 10 bar at 20 mA");

  await page.goto(base + "/maintenance-reliability.html", { waitUntil: "domcontentloaded" });
  await page.locator("#mtbfInput").fill("200");
  await page.locator("#mttrInput").fill("10");
  const recalculatedAvailability = await page.locator("#availabilityResult").textContent();
  if (!recalculatedAvailability || !recalculatedAvailability.includes("95.24%")) failures.push("Availability calculator did not recalculate to 95.24%");

  const availability = await page.locator("#availabilityResult").textContent();
  if (!availability || !availability.includes("95.24%")) failures.push("Maintenance availability calculator returned unexpected result after input change: " + availability);

  const sitemapResponse = await page.request.get(base + "/sitemap.xml");
  const sitemapText = await sitemapResponse.text();
  if (!sitemapResponse.ok() || (sitemapText.match(/<loc>/g) || []).length < 86) failures.push("Sitemap is unavailable or does not contain the expected 86 public URLs");
  const robotsResponse = await page.request.get(base + "/robots.txt");
  const robotsText = await robotsResponse.text();
  if (!robotsResponse.ok() || !robotsText.includes("sitemap.xml")) failures.push("robots.txt does not expose the sitemap");
  const adsResponse = await page.request.get(base + "/ads.txt");
  const adsText = await adsResponse.text();
  if (!adsResponse.ok() || !adsText.includes("pub-1876528464618819")) failures.push("ads.txt publisher declaration is unavailable");

  const allSitemapResponse = await page.request.get(base + "/sitemap.xml");
  const allSitemapXml = await allSitemapResponse.text();
  const allPublicPages = [...allSitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname);
  const alreadyChecked = new Set(paths);
  for (const path of allPublicPages) {
    if (alreadyChecked.has(path)) continue;
    await page.setViewportSize({ width: 360, height: 900 });
    const response = await page.goto(base + path, { waitUntil: "domcontentloaded" });
    if (!response || !response.ok()) {
      failures.push(path + " failed to load in the all-page mobile audit");
      continue;
    }
    const layout = await page.evaluate(() => ({ width: window.innerWidth, documentWidth: document.documentElement.scrollWidth, bodyWidth: document.body.scrollWidth }));
    if (layout.documentWidth > 362 || layout.bodyWidth > 362) {
      const offenders = await page.evaluate(() => Array.from(document.querySelectorAll("body *")).map(el => {
        const rect = el.getBoundingClientRect();
        return { tag: el.tagName, id: el.id, className: typeof el.className === "string" ? el.className : "", left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width), scrollWidth: el.scrollWidth, clientWidth: el.clientWidth };
      }).filter(item => item.right > window.innerWidth + 1 || item.left < -1).sort((a,b) => b.right - a.right).slice(0,12));
      failures.push(path + " overflows at 360px: " + JSON.stringify(layout) + " offenders=" + JSON.stringify(offenders));
    }
  }

  await page.goto(base + "/learning-library.html", { waitUntil: "domcontentloaded" });
  const curriculumPdfLink = page.locator('a[href="curriculum.pdf"]');
  if (await curriculumPdfLink.count() !== 1 ||
      await curriculumPdfLink.getAttribute("target") !== "_blank" ||
      await curriculumPdfLink.getAttribute("download") !== null) {
    failures.push("Curriculum PDF link is missing, not set to open in a new tab, or forces a download");
  }
  const pdfResponse = await page.request.get(base + "/curriculum.pdf");
  const pdfBytes = await pdfResponse.body();
  const pdfDisposition = pdfResponse.headers()["content-disposition"] || "";
  if (!pdfResponse.ok() || pdfBytes.subarray(0, 5).toString() !== "%PDF-" ||
      !(pdfResponse.headers()["content-type"] || "").includes("application/pdf") ||
      /attachment/i.test(pdfDisposition)) {
    failures.push("Curriculum PDF is missing, inaccessible, invalid or served as a forced attachment");
  }


  const bilingualDepthChecks = [
    ["/finite-element-analysis-structural-simulation.html", "Fakkeenya hand-check — tie bar"],
    ["/cad-engineering-drawings-gdt.html", "Fakkeenya integrated — shaft fi hub"],
    ["/thermal-engineering-simulation-heat-transfer.html", "Thermal resistance example"],
    ["/industrial-robotics-kinematics.html", "Forward kinematics — two-link planar arm"],
    ["/electromagnetic-field-simulation-machines.html", "636.6 ampere-turns"],
    ["/embedded-systems-microcontrollers.html", "ADC code≈2048"],
    ["/digital-twins-model-based-systems-engineering.html", "warning threshold fakkeenyaa 80°C"],
    ["/engineering-design-optimisation-sensitivity.html", "24.8 mm"],
    ["/electromechanical-system-modelling-cosimulation.html", "di/dt=(V−Ri−Kₑω)/L"],
    ["/advanced-engineering-mechanics-dynamics-vibration.html", "15 rad/s²"],
    ["/engineering-statistics-measurement-uncertainty.html", "u(x̄)=s/√5≈0.071°C"],
    ["/reliability-engineering-fmea-root-cause-analysis.html", "0.819"],
    ["/numerical-methods-engineering-computation.html", "midpoint √2≈1.4142"],
    ["/engineering-research-methodology-experimental-design.html", "80%"],
    ["/plc-conveyor-automation-design.html", "T12: power restoration"],
    ["/linear-algebra-complex-numbers-engineering.html", "Fx=500cos30°=433.0 N"],
    ["/engineering-innovation-product-development.html", "Technology Readiness Level (TRL) 1–9"],
    ["/professional-engineering-practice-ethics-standards.html", "STOP–ASSESS–ESCALATE"],
    ["/advanced-electromechanical-research-capstone.html", "Verification evidence"],
    ["/industrial-asset-management-lifecycle-engineering.html", "TCO(A)=100,000+5×18,000=190,000"],
    ["/refrigeration-air-conditioning-vapour-compression.html", "COPR=8.0/2.0=4.0"],
    ["/steam-gas-turbines-energy-conversion.html", "Pelectric=4,920×0.98×0.96≈4,626 kW"],
    ["/industrial-communication-networks.html", "253/10=25.3 °C"],
    ["/level-3-advanced-mechanical-engineering.html", "τ=16T/(πd³)"],
    ["/level-2-advanced-electrical-engineering.html", "P=√3×400×10×0.8=5.54 kW"],
    ["/level-5-industrial-automation-robotics-embedded.html", "pressure=50 bar"],
    ["/hydraulic-pneumatic-power-transmission.html", "F₁=pA₁≈19.6 kN"],
    ["/level-1-engineering-foundations.html", "F=ma"],
    ["/engineering-design-methodology-requirements.html", "Requirement ID: DR-01"],
    ["/computational-fluid-dynamics-electromechanical.html", "Re≈6667"],
    ["/thermal-engineering-simulation-heat-transfer.html", "Biot number Bi=hLc/k"],

    ["/engineering-calculus-electromechanical.html", "Fakkeenya D — Angular acceleration"],
    ["/thermodynamics-heat-transfer-foundations.html", "Fakkeenya E — Heat-engine efficiency"],
    ["/advanced-electrical-circuit-analysis.html", "Fakkeenya E — Balanced star load"],
    ["/electrical-power-systems-protection.html", "Fakkeenya D — Power-factor correction"],
    ["/engineering-mechanics-materials-foundations.html", "Fakkeenya D — Shaft torque fi power"]
  ];
  const specialBilingualChecks = [
    ["/learning-system.html", "#systemLanguageToggle", "Ibsi → Fakkii → Shallaggi → Simuleessi → Hojii irra oolchi → Madaali"],
    ["/advanced-electromechanical-roadmap.html", "#languageToggle", "Sadarkaa 8: Qorannoo, Kalaqa fi Hojii Ogummaa"],
    ["/electrical-motors-transformers-guide.html", "#language", "s=(1500−1440)/1500=0.04; slip=4%"],
    ["/regenerative-braking-energy-recovery.html", "#rb-lang", "Ekin=½Jω²≈0.5×0.8×157.08²≈9.87 kJ"],
    ["/servo-drives-precision-motion-control.html", "#sd-lang", "Tacc=Jα≈0.012×523.6≈6.28 N·m"]
  ];
  for (const [path, selector, marker] of specialBilingualChecks) {
    await page.evaluate(() => localStorage.removeItem("eme-language"));
    await page.goto(base + path, { waitUntil: "domcontentloaded" });
    if (path === "/learning-system.html") await page.locator("#systemMenuToggle").click();
    await page.locator(selector).click();
    const bodyText = await page.locator("body").innerText();
    if (await page.locator("html").getAttribute("lang") !== "om" || !bodyText.includes(marker)) {
      failures.push(path + " did not expose the expanded Oromo learning guide");
    }
  }

  for (const [path, marker] of bilingualDepthChecks) {
    await page.evaluate(() => localStorage.removeItem("eme-language"));
    await page.goto(base + path, { waitUntil: "domcontentloaded" });
    const languageButton = page.locator("[data-curriculum-language-toggle], #languageBtn, #languageToggle, [data-site-language-toggle]").first();
    await languageButton.click();
    const translated = await page.locator(".curriculum-om").innerText();
    if (await page.locator("html").getAttribute("lang") !== "om" || !translated.includes(marker)) {
      failures.push(path + " did not expose the expanded Oromo worked-example content");
    }
    if (translated.includes("hanga hiika guutuutti Afaan Ingiliffaan jiraachuu danda'a")) {
      failures.push(path + " still contains the summary-only translation disclaimer");
    }
  }

  await page.evaluate(() => localStorage.removeItem("eme-language"));
  await page.goto(base + "/mechanical-shaft-design-bending-torsion-fatigue.html", { waitUntil: "domcontentloaded" });
  await page.locator("#ms-lang").click();
  if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Shaft-design language toggle did not set Oromo document language");
  const shaftOromoText = (await page.locator(".ms-om").allTextContents()).join(" ");
  if (!shaftOromoText.includes("σvm = √(σb² + 3τt²)")) failures.push("Shaft-design Oromo engineering detail was not exposed");

  await page.reload({ waitUntil: "domcontentloaded" });
  if (await page.locator("html").getAttribute("lang") !== "om" || !(await page.locator("body").evaluate(el => el.classList.contains("ms-om-mode")))) {
    failures.push("Shaft-design language preference did not persist after reload");
  }
  await page.locator("#ms-lang").click();
  if (await page.locator("html").getAttribute("lang") !== "en") failures.push("Shaft-design language toggle did not return to English");

  // Step 6: deeper Afaan Oromoo content and language-state regression checks.
  await page.evaluate(() => localStorage.removeItem("eme-language"));
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto(base + "/electronics-engineering-foundations.html", { waitUntil: "domcontentloaded" });
  const foundationsButton = page.locator("#languageBtn");
  if (await foundationsButton.count() !== 1) {
    failures.push("Electronics Foundations language switcher is missing or duplicated");
  } else {
    if (await page.locator("main.en").isHidden()) failures.push("Electronics Foundations English lesson should be visible by default");
    await foundationsButton.click();
    const foundationsOromo = page.locator("main.om");
    try {
      await foundationsOromo.waitFor({ state: "visible", timeout: 3000 });
    } catch (error) {
      failures.push("Electronics Foundations Oromo lesson did not become visible after switching language");
    }
    const foundationsOromoText = await foundationsOromo.evaluate(el => el.textContent || "");
    if (await page.locator("html").getAttribute("lang") !== "om" ||
        !(await foundationsOromo.isVisible()) ||
        !foundationsOromoText.includes("Fakkeenya 1 — Resistor LED daangessu") ||
        !foundationsOromoText.includes("Hojii elektirooniksii nageenya qabu")) {
      failures.push("Electronics Foundations did not expose its expanded Oromo teaching content");
    }
    if (!(await page.locator("main.en").isHidden())) failures.push("Electronics Foundations English lesson remained visible in Oromo mode");
    await page.reload({ waitUntil: "domcontentloaded" });
    if (await page.locator("html").getAttribute("lang") !== "om" || !(await page.locator("main.om").isVisible())) {
      failures.push("Electronics Foundations Oromo preference did not persist after reload");
    }
    await page.locator("#languageBtn").click();
    if (await page.locator("html").getAttribute("lang") !== "en" || await page.locator("main.en").isHidden()) {
      failures.push("Electronics Foundations did not switch back to English");
    }
  }
  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) failures.push("Electronics Foundations has horizontal overflow at " + width + "px");
  }

  await page.evaluate(() => localStorage.removeItem("eme-language"));
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto(base + "/level-4-electronics-instrumentation-control.html", { waitUntil: "domcontentloaded" });
  const level4Button = page.locator("[data-curriculum-language-toggle]");
  if (await level4Button.count() !== 1) {
    failures.push("Level 4 curriculum language switcher is missing or duplicated");
  } else {
    await level4Button.click();
    const level4Oromo = await page.locator(".curriculum-om").innerText();
    if (await page.locator("html").getAttribute("lang") !== "om" ||
        !(await page.locator(".curriculum-om").isVisible()) ||
        !level4Oromo.includes("Fakkeenya 4–20 mA") ||
        !level4Oromo.includes("PID controller") ||
        !level4Oromo.includes("Shaakala laboratory fi pirojektii")) {
      failures.push("Level 4 did not expose expanded Oromo instrumentation and control teaching content");
    }
    if (!(await page.locator(".curriculum-english").isHidden())) failures.push("Level 4 English curriculum remained visible in Oromo mode");
    await page.reload({ waitUntil: "domcontentloaded" });
    if (await page.locator("html").getAttribute("lang") !== "om" || !(await page.locator(".curriculum-om").isVisible())) {
      failures.push("Level 4 Oromo preference did not persist after reload");
    }
    await page.locator("[data-curriculum-language-toggle]").click();
    if (await page.locator("html").getAttribute("lang") !== "en" || await page.locator(".curriculum-english").isHidden()) {
      failures.push("Level 4 did not switch back to English");
    }
  }
  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) failures.push("Level 4 curriculum has horizontal overflow at " + width + "px");
  }

  await page.evaluate(() => localStorage.removeItem("eme-language"));
  await page.setViewportSize({ width: 360, height: 900 });
  await page.goto(base + "/learning-library.html", { waitUntil: "domcontentloaded" });
  if (await page.locator('a[href="engineering-assessment-centre.html"]').count() !== 1) failures.push("Learning Library does not expose the Engineering Assessment Centre exactly once");
  await page.goto(base + "/virtual-engineering-laboratory.html", { waitUntil: "domcontentloaded" });
  if (await page.locator("#dcCurrent").innerText() !== "2.00 A" || await page.locator("#dcPower").innerText() !== "24.0 W") failures.push("Virtual laboratory DC model defaults are incorrect");
  await page.locator("#dcVoltage").evaluate(el => { el.value = "24"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  if (await page.locator("#dcCurrent").innerText() !== "4.00 A" || await page.locator("#dcPower").innerText() !== "96.0 W") failures.push("Virtual laboratory did not recalculate Ohm's law after voltage change");
  if (await page.locator("#syncSpeed").innerText() !== "1500 rpm" || await page.locator("#rotorSpeed").innerText() !== "1440.0 rpm") failures.push("Virtual laboratory induction motor defaults are incorrect");
  await page.locator("#poles").evaluate(el => { el.value = "6"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  if (await page.locator("#syncSpeed").innerText() !== "1000 rpm") failures.push("Virtual laboratory motor pole adjustment did not update synchronous speed");
  if (await page.locator("#hydForce").innerText() !== "10.00 kN") failures.push("Virtual laboratory hydraulic force default is incorrect");
  await page.locator("#area").evaluate(el => { el.value = "20"; el.dispatchEvent(new Event("input", { bubbles: true })); });
  if (await page.locator("#hydForce").innerText() !== "20.00 kN") failures.push("Virtual laboratory hydraulic force did not update with piston area");
  await page.locator("#languageToggle").click();
  if (await page.locator("html").getAttribute("lang") !== "om" || !(await page.locator("h1").innerText()).includes("Laboratoorii")) failures.push("Virtual laboratory Afaan Oromoo translation failed");
  await page.reload({ waitUntil: "domcontentloaded" });
  if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Virtual laboratory did not persist language preference");
  await page.locator("#languageToggle").click();
  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) failures.push("Virtual laboratory has horizontal overflow at " + width + "px");
  }
  await page.goto(base + "/learning-library.html", { waitUntil: "domcontentloaded" });
  if (await page.locator('a[href="virtual-engineering-laboratory.html"]').count() !== 1) failures.push("Learning Library does not expose Virtual Engineering Laboratory exactly once");

  await page.goto(base + "/practical-projects-lab-reports.html", { waitUntil: "domcontentloaded" });
  if (await page.locator("#modelPrimary").innerText() !== "2.00 A" || await page.locator("#modelSecondary").innerText() !== "Resistor power: 24.00 W") failures.push("Practical project DC defaults are incorrect");
  const localReportDate = await page.evaluate(() => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0"); });
  if (await page.locator("#reportDate").inputValue() !== localReportDate) failures.push("Practical report default date does not use the device's local date");
  await page.locator("#inputA").fill("49");
  if (await page.locator("#modelPrimary").innerText() !== "—") failures.push("Practical project accepted DC voltage outside the configured range");
  await page.locator("#inputA").fill("24");
  if (await page.locator("#modelPrimary").innerText() !== "4.00 A" || await page.locator("#modelSecondary").innerText() !== "Resistor power: 96.00 W") failures.push("Practical project DC calculation did not update");
  await page.locator("#projectSelect").selectOption("motor");
  if (await page.locator("#modelPrimary").innerText() !== "1500.0 rpm synchronous" || await page.locator("#modelSecondary").innerText() !== "Rotor speed: 1440.0 rpm") failures.push("Practical project motor defaults are incorrect");
  await page.locator("#inputB").fill("3");
  if (await page.locator("#modelPrimary").innerText() !== "—") failures.push("Practical project accepted an invalid odd induction-motor pole count");
  await page.locator("#inputB").fill("6");
  await page.locator("#inputC").fill("12.5");
  if (await page.locator("#modelPrimary").innerText() !== "—") failures.push("Practical project accepted slip outside the configured range");
  await page.locator("#inputC").fill("4");
  if (await page.locator("#modelPrimary").innerText() !== "1000.0 rpm synchronous" || await page.locator("#modelSecondary").innerText() !== "Rotor speed: 960.0 rpm") failures.push("Practical project motor calculation did not update");
  await page.locator("#projectSelect").selectOption("hyd");
  if (await page.locator("#modelPrimary").innerText() !== "10.00 kN") failures.push("Practical project hydraulic default is incorrect");
  await page.locator("#inputB").fill("20");
  if (await page.locator("#modelPrimary").innerText() !== "20.00 kN") failures.push("Practical project hydraulic force did not update");
  await page.locator("#studentName").fill("Test learner");
  await page.locator("#objective").fill("Study the relationship between pressure and piston area.");
  await page.locator("#method").fill("Changed one input at a time in the educational model.");
  await page.locator("#observations").fill("The calculated force doubled when area doubled.");
  await page.locator("#conclusion").fill("Force is proportional to piston area in this ideal model.");
  await page.locator("#obsLabel").fill("Trial 1");
  await page.locator("#obsValue").fill("20");
  await page.locator("#obsUnit").fill("kN");
  await page.locator("#obsNote").fill("Simulated model output");
  await page.locator("#addObservation").click();
  if (await page.locator("#observationRows tr").count() !== 1 || !(await page.locator("#previewObservationTable").innerText()).includes("Trial 1")) failures.push("Practical report observation was not recorded");
  if (!(await page.locator("#previewObjective").innerText()).includes("pressure and piston area") || !(await page.locator("#previewAuthor").innerText()).includes("Test learner")) failures.push("Practical report preview did not include report details");
  await page.evaluate(() => { window.__emePrintCalled = false; window.print = () => { window.__emePrintCalled = true; }; });
  await page.locator("#printReport").click();
  if (!(await page.evaluate(() => window.__emePrintCalled))) failures.push("Practical report Print / Save as PDF action did not invoke the print workflow");
  await page.locator("#observationRows button.remove").click();
  if (await page.locator("#observationRows tr").count() !== 1 || !(await page.locator("#observationRows").innerText()).includes("No observations")) failures.push("Practical report observation removal or empty state failed");
  await page.locator("#resetReport").click();
  if (await page.locator("#studentName").inputValue() !== "" || await page.locator("#objective").inputValue() !== "") failures.push("Practical report reset did not clear report fields");
  // Validate report-state preservation on the PR preview and after merge on Production.
  await page.locator("#projectSelect").selectOption("dc");
    await page.locator("#inputA").fill("18");
    await page.locator("#inputB").fill("9");
    await page.locator("#studentName").fill("Language preservation test");
    await page.locator("#reportDate").fill("2026-12-01");
    await page.locator("#objective").fill("Preserve this objective.");
    await page.locator("#method").fill("Preserve this method.");
    await page.locator("#observations").fill("Preserve this discussion.");
    await page.locator("#conclusion").fill("Preserve this conclusion.");
    await page.locator("#obsLabel").fill("Preserved trial");
    await page.locator("#obsValue").fill("2");
    await page.locator("#obsUnit").fill("A");
    await page.locator("#obsNote").fill("Simulated");
    await page.locator("#addObservation").click();
    await page.locator("#obsLabel").fill("Pending observation");
    await page.locator("#obsValue").fill("3");
    await page.locator("#obsUnit").fill("A");
    await page.locator("#obsNote").fill("Not yet submitted");
    await page.locator("#languageToggle").click();
    if (await page.locator("#languageToggle").getAttribute("aria-pressed") !== "true") failures.push("Practical report language toggle did not expose its active Afaan Oromoo state");
    if (await page.locator("#projectSelect").inputValue() !== "dc" ||
        await page.locator("#inputA").inputValue() !== "18" ||
        await page.locator("#inputB").inputValue() !== "9" ||
        await page.locator("#modelPrimary").innerText() !== "2.00 A" ||
        await page.locator("#studentName").inputValue() !== "Language preservation test" ||
        await page.locator("#reportDate").inputValue() !== "2026-12-01" ||
        await page.locator("#objective").inputValue() !== "Preserve this objective." ||
        await page.locator("#method").inputValue() !== "Preserve this method." ||
        await page.locator("#observations").inputValue() !== "Preserve this discussion." ||
        await page.locator("#conclusion").inputValue() !== "Preserve this conclusion." ||
        await page.locator("#obsLabel").inputValue() !== "Pending observation" ||
        await page.locator("#obsValue").inputValue() !== "3" ||
        await page.locator("#obsUnit").inputValue() !== "A" ||
        await page.locator("#obsNote").inputValue() !== "Not yet submitted" ||
        (await page.locator("#previewObservationTable").innerText()).indexOf("Preserved trial") < 0 ||
        await page.locator("#previewObjective").innerText() !== "Preserve this objective.") {
      failures.push("Practical report language toggle did not preserve project inputs, report fields, saved observations, pending observation inputs and calculated preview");
    }
    await page.locator("#languageToggle").click();
    if (await page.locator("#languageToggle").getAttribute("aria-pressed") !== "false") failures.push("Practical report language toggle did not expose its English inactive state");
    if (await page.locator("html").getAttribute("lang") !== "en" ||
        await page.locator("#projectSelect").inputValue() !== "dc" ||
        await page.locator("#inputA").inputValue() !== "18" ||
        await page.locator("#inputB").inputValue() !== "9" ||
        await page.locator("#modelPrimary").innerText() !== "2.00 A" ||
        await page.locator("#studentName").inputValue() !== "Language preservation test" ||
        await page.locator("#reportDate").inputValue() !== "2026-12-01" ||
        await page.locator("#objective").inputValue() !== "Preserve this objective." ||
        await page.locator("#method").inputValue() !== "Preserve this method." ||
        await page.locator("#observations").inputValue() !== "Preserve this discussion." ||
        await page.locator("#conclusion").inputValue() !== "Preserve this conclusion." ||
        await page.locator("#obsLabel").inputValue() !== "Pending observation" ||
        await page.locator("#obsValue").inputValue() !== "3" ||
        await page.locator("#obsUnit").inputValue() !== "A" ||
        await page.locator("#obsNote").inputValue() !== "Not yet submitted" ||
        !(await page.locator("#previewObservationTable").innerText()).includes("Preserved trial") ||
        await page.locator("#previewObjective").innerText() !== "Preserve this objective.") {
      failures.push("Practical report did not preserve the complete project, report, saved-observation and pending-entry state when switching back to English");
    }
    await page.locator("#languageToggle").click();
  
  if (await page.locator("html").getAttribute("lang") !== "om" || !(await page.locator("h1").innerText()).includes("Pirojektoota")) failures.push("Practical project Afaan Oromoo translation failed");
  await page.reload({ waitUntil: "domcontentloaded" });
  if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Practical project language preference did not persist");
  await page.locator("#languageToggle").click();
  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) failures.push("Practical project workspace has horizontal overflow at " + width + "px");
  }
  // Freeze UTC just after midnight while the browser is still on the previous local day.
  // This deterministically catches accidental use of toISOString().slice(0, 10).
  const timezoneContext = await browser.newContext({ timezoneId: "Pacific/Pago_Pago" });
  const timezonePage = await timezoneContext.newPage();
  await timezonePage.clock.install({ time: new Date("2026-12-27T00:30:00.000Z") });
  await timezonePage.goto(base + "/practical-projects-lab-reports.html", { waitUntil: "domcontentloaded" });
  const expectedLocalDate = await timezonePage.evaluate(() => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); });
  if (expectedLocalDate !== "2026-12-26") failures.push("Timezone regression fixture did not establish the expected previous local calendar day");
  if (await timezonePage.locator("#reportDate").inputValue() !== "2026-12-26") failures.push("Practical report default date did not use the device local calendar date across a UTC date boundary");
  await timezoneContext.close();
  await page.goto(base + "/learning-library.html", { waitUntil: "domcontentloaded" });
  if (await page.locator('a[href="practical-projects-lab-reports.html"]').count() !== 1) failures.push("Learning Library does not expose Practical Projects & Lab Reports exactly once");
  await page.goto(base + "/projects.html", { waitUntil: "domcontentloaded" });
  if (await page.locator('a[href="practical-projects-lab-reports.html"]').count() !== 1) failures.push("Projects directory does not expose the practical report workspace exactly once");

  // Step 11: engineering portfolio and data-analysis workspace.
  await page.evaluate(() => { localStorage.removeItem("eme-portfolio-data-v1"); localStorage.removeItem("eme-language"); });
  await page.goto(base + "/engineering-portfolio-data-analysis.html", { waitUntil: "domcontentloaded" });
  await page.locator("#loadExample").click();
  if (await page.locator("#dataRows tr").count() !== 5 || await page.locator("#count").innerText() !== "5") failures.push("Portfolio example dataset did not load five measurements");
  if (await page.locator("#mean").innerText() !== "0.596" || await page.locator("#sd").innerText() === "—") failures.push("Portfolio descriptive statistics are incorrect");
  if (await page.locator("#slope").innerText() === "—" || await page.locator("#rSquared").innerText() === "—" || await page.locator("#scatterChart circle.point").count() !== 5) failures.push("Portfolio regression or scatter chart did not render");
  await page.locator("#xValue").fill("12");
  await page.locator("#yValue").fill("1.2");
  await page.locator("#addPoint").click();
  if (await page.locator("#count").innerText() !== "6") failures.push("Portfolio measurement entry did not append a row");
  await page.locator("#entryTitle").fill("Test I-V experiment");
  await page.locator("#entryNotes").fill("Illustrative dataset; method and limitations recorded.");
  await page.locator("#saveEntry").click();
  if (!(await page.locator("#portfolioList").innerText()).includes("Test I-V experiment")) failures.push("Portfolio entry did not save or render");
  await page.reload({ waitUntil: "domcontentloaded" });
  if (await page.locator("#count").innerText() !== "6" || !(await page.locator("#portfolioList").innerText()).includes("Test I-V experiment")) failures.push("Portfolio dataset or entry did not persist locally after reload");
  await page.locator("#languageToggle").click();
  if (await page.locator("html").getAttribute("lang") !== "om" || !(await page.locator("h1").innerText()).includes("Kuusaa Hojii")) failures.push("Portfolio Afaan Oromoo language toggle failed");
  await page.reload({ waitUntil: "domcontentloaded" });
  if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Portfolio language preference did not persist");
  await page.locator("#languageToggle").click();
  await page.locator("#clearData").click();
  if (await page.locator("#count").innerText() !== "0") failures.push("Portfolio clear dataset control did not clear observations");
  await page.locator("#csvFile").setInputFiles({ name: "measurements.csv", mimeType: "text/csv", buffer: Buffer.from("x,y\n1,2\n2,4\n3,6") });
  await page.waitForFunction(() => document.querySelector("#count")?.textContent === "3");
  if (await page.locator("#count").innerText() !== "3" || await page.locator("#mean").innerText() !== "4") failures.push("Portfolio CSV import did not parse numeric X-Y rows");
  await page.setViewportSize({ width: 360, height: 800 });
  await page.locator("#menuToggle").click();
  if (await page.locator("#menuToggle").getAttribute("aria-expanded") !== "true" || !(await page.locator("#mainNavigation").isVisible())) failures.push("Portfolio mobile navigation did not open");
  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) failures.push("Portfolio workspace has horizontal overflow at " + width + "px");
  }
  await page.goto(base + "/learning-library.html", { waitUntil: "domcontentloaded" });
  if (await page.locator('a[href="engineering-portfolio-data-analysis.html"]').count() !== 1) failures.push("Learning Library does not expose the Step 11 workspace exactly once");
  await page.goto(base + "/projects.html", { waitUntil: "domcontentloaded" });
  if (await page.locator('a[href="engineering-portfolio-data-analysis.html"]').count() !== 1) failures.push("Projects directory does not expose the Step 11 workspace exactly once");

  await page.goto(base + "/engineering-assessment-centre.html", { waitUntil: "domcontentloaded" });
  if (await page.locator("#questions .question").count() !== 14) failures.push("Assessment Centre did not render all 14 questions");
  if (await page.locator("#answeredCount").innerText() !== "0 of 14 answered") failures.push("Assessment Centre initial progress count is incorrect");
  await page.locator("#submitAssessment").click();
  if (await page.locator("#result").isVisible() || !(await page.locator("#answeredCount").innerText()).includes("Please answer all 14")) failures.push("Assessment Centre accepted an incomplete submission");
  const assessmentAnswers = [1,2,1,1,1,0,1,0,1,2,1,1,1,1];
  for (let i = 0; i < assessmentAnswers.length; i++) {
    await page.locator('input[name="q' + i + '"][value="' + assessmentAnswers[i] + '"]').check();
  }
  if (await page.locator("#answeredCount").innerText() !== "14 of 14 answered") failures.push("Assessment Centre progress did not count all answers");
  await page.locator("#submitAssessment").click();
  if (!(await page.locator("#result").isVisible()) || !(await page.locator("#score").innerText()).startsWith("14 / 14")) failures.push("Assessment Centre did not calculate the full correct score");
  if (await page.locator("#questions .feedback:not([hidden])").count() !== 14) failures.push("Assessment Centre did not show explanations for every question");
  await page.locator("#languageToggle").click();
  await page.waitForFunction(() => document.documentElement.lang === "om" &&
    document.querySelector("#question-0 h2")?.textContent.includes("Dhiyeessiin") &&
    document.querySelector("#question-0 .feedback")?.textContent.includes("Seerri Ohm"), { timeout: 5000 });
  if (await page.locator("html").getAttribute("lang") !== "om" ||
      !(await page.locator("#question-0 h2").innerText()).includes("Dhiyeessiin") ||
      !(await page.locator("#question-0 .feedback").innerText()).includes("Seerri Ohm") ||
      await page.locator("#submitAssessment").innerText() !== "Madaallii ergi" ||
      await page.locator("#resetAssessment").innerText() !== "Irra deebi'i" ||
      await page.locator("#languageToggle").innerText() !== "English") {
    failures.push("Assessment Centre did not translate questions and explanations into Afaan Oromoo");
  }
  await page.locator("#resetAssessment").click();
  if (await page.locator("#result").isVisible() || await page.locator("#answeredCount").innerText() !== "0 / 14 deebifame") failures.push("Assessment Centre reset did not clear answers and results");
  await page.reload({ waitUntil: "domcontentloaded" });
  if (await page.locator("html").getAttribute("lang") !== "om" ||
      !(await page.locator("#question-0 h2").innerText()).includes("Dhiyeessiin")) {
    failures.push("Assessment Centre did not restore saved Afaan Oromoo language after reload");
  }
  for (let i = 0; i < assessmentAnswers.length; i++) {
    const wrong = (assessmentAnswers[i] + 1) % 4;
    await page.locator('input[name="q' + i + '"][value="' + wrong + '"]').check();
  }
  await page.locator("#submitAssessment").click();
  if (!(await page.locator("#score").innerText()).startsWith("0 / 14") ||
      await page.locator("#questions .feedback.incorrect:not([hidden])").count() !== 14 ||
      !(await page.locator("#question-0 .feedback").innerText()).includes("Deebiin sirrii: 2 A")) {
    failures.push("Assessment Centre did not correctly mark incorrect answers");
  }

  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const dimensions = await page.evaluate(() => ({ width: innerWidth, documentWidth: document.documentElement.scrollWidth }));
    if (dimensions.documentWidth > dimensions.width + 2) failures.push("Assessment Centre has horizontal overflow at " + width + "px");
  }

  if (failures.length) {
    console.error("EME browser checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    const normalizePath = path => path.startsWith("/") ? path : "/" + path;
    const uniquePublicPageCount = new Set(allPublicPages.map(normalizePath)).size;
    const priorityPageCount = new Set([...paths, ...bilingualSummaryPages].map(normalizePath)).size;
    console.log(`EME browser checks passed: ${uniquePublicPageCount} sitemap pages at 360px, ${paths.length} primary pages at four viewport widths, ${priorityPageCount} priority pages with bilingual checks, plus interactive models, navigation and PDF verification.`);
  }
} finally {
  await browser.close();
}
