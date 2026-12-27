import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:4173";
const failures = [];
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  page.on("pageerror", error => failures.push("Regenerative lesson JavaScript error: " + error.message));
  const response = await page.goto(base + "/regenerative-braking-energy-recovery.html", { waitUntil: "domcontentloaded" });
  if (!response || !response.ok()) throw new Error("Regenerative lesson did not load");

  const sections = ["outcomes", "explain", "illustrate", "calculate", "design", "simulate", "lab", "apply", "assess", "troubleshoot", "project", "references"];
  for (const id of sections) if (await page.locator("#" + id).count() !== 1) failures.push("Missing or duplicate lesson section: " + id);
  let output = await page.locator("#rb-out").innerText();
  if (await page.locator("#rb-e").inputValue() !== "70") failures.push("Default recovery efficiency must match the displayed 6.91 kJ estimate");
  const heroEnglish = await page.locator("header .rb-en").allTextContents();
  const heroOromo = await page.locator("header .rb-om").allTextContents();
  if (heroEnglish.join(" ").toLowerCase().includes("simulate a deceleration")) failures.push("Hero must not describe the kinetic-energy estimator as a deceleration simulation");
  if (heroOromo.join(" ").toLowerCase().includes("simuleessi")) failures.push("Afaan Oromoo hero must not describe the estimator as a deceleration simulation");
  if (!output.includes("9.87 kJ") || !output.includes("6.91 kJ")) failures.push("Default simulator must show 9.87 kJ initial and 6.91 kJ recovered");
  if (await page.locator("#design table tbody tr").count() !== 5) failures.push("Component-selection matrix must cover five system groups");
  if (await page.locator("#explain table").count() !== 2) failures.push("Explanation must include four-quadrant and braking-method comparison tables");
  if (await page.locator("#explain table").first().locator("tbody tr").count() !== 4) failures.push("Four-quadrant torque-speed table must cover all four quadrants");
  if (await page.locator("#explain table").nth(1).locator("tbody tr").count() !== 3) failures.push("Braking-method comparison must distinguish regenerative, resistor and mechanical braking");
  if (!(await page.locator("#simulate").innerText()).includes("Equivalent inertia J")) failures.push("Simulator inertia label is missing");

  const simulatorStage = (await page.locator("#simulate .rb-k").textContent()) || "";
  const simulatorHeading = (await page.locator("#simulate h2.rb-en").textContent()) || "";
  const simulatorLimitations = (await page.locator("#simulate .rb-warning.rb-en").textContent()) || "";
  if (!simulatorLimitations.includes("not a time-domain drive simulation")) failures.push("Simulator limitations must clearly state that it is an energy estimator only");
  if (simulatorStage.includes("Simulate it") || simulatorHeading.includes("Interactive deceleration energy estimator")) failures.push("Simulator heading must describe an energy estimator, not a deceleration simulation");
  if (!simulatorStage.includes("Estimate it") || !simulatorHeading.includes("Interactive kinetic-energy estimator")) failures.push("Simulator heading must positively identify the kinetic-energy estimator");
  if (await page.locator("#lab table tbody tr").count() !== 4) failures.push("Virtual laboratory must contain four cases");
  if (await page.locator("#troubleshoot table tbody tr").count() !== 5) failures.push("Troubleshooting must contain five evidence-led cases");
  if (await page.locator("#project table tbody tr").count() !== 6) failures.push("Project rubric must contain six criteria");
  const weights = await page.locator("#project table tbody tr td:last-child").allTextContents();
  const total = weights.reduce((sum, value) => sum + Number(value.replace("%", "").trim()), 0);
  if (total !== 100) failures.push("Project rubric must total 100%; got " + total);
  if (await page.locator("#references a[href*='library.e.abb.com']").count() !== 1) failures.push("Official ABB regenerative-drive reference is missing");
  if (await page.locator("#references a[href*='sieportal.siemens.com']").count() !== 1) failures.push("Official Siemens regenerative-feedback reference is missing");
  if (await page.locator("#references a[href*='webstore.iec.ch/en/publication/111276']").count() !== 1) failures.push("IEC 61800-9-2 consolidated reference is missing");
  if (await page.locator("#references a[href*='webstore.iec.ch/en/publication/89795']").count() !== 1) failures.push("IEC 61800-9-1:2026 reference is missing");

  const invalidInputs = [
    ["#rb-j", "0"], ["#rb-j", "10000.01"], ["#rb-j", "0.805"], ["#rb-j", ""],
    ["#rb-n", "0"], ["#rb-n", "10001"], ["#rb-n", "1500.5"], ["#rb-n", ""],
    ["#rb-e", "-1"], ["#rb-e", "101"], ["#rb-e", "70.5"], ["#rb-e", ""]
  ];
  for (const [selector, value] of invalidInputs) {
    await page.locator(selector).fill(value);
    if (await page.locator(selector).evaluate(el => el.checkValidity())) failures.push("Simulator accepted invalid input " + selector + "=" + value);
    if (!(await page.locator("#rb-out").innerText()).includes("Enter values within")) failures.push("Simulator did not show English range guidance for " + selector + "=" + value);
  }

  await page.locator("#rb-j").fill("0.8");
  await page.locator("#rb-n").fill("1500");
  await page.locator("#rb-e").fill("65");
  output = await page.locator("#rb-out").innerText();
  if (!output.includes("9.87 kJ") || !output.includes("6.42 kJ")) failures.push("Case A simulator result is incorrect");
  await page.locator("#rb-j").fill("1.2");
  await page.locator("#rb-n").fill("1000");
  await page.locator("#rb-e").fill("70");
  output = await page.locator("#rb-out").innerText();
  if (!output.includes("6.58 kJ") || !output.includes("4.61 kJ")) failures.push("Case B simulator result is incorrect");
  await page.locator("#rb-e").fill("0");
  if (!(await page.locator("#rb-out").innerText()).includes("0.00 kJ")) failures.push("Zero recovery efficiency must be accepted");

  await page.locator("#rb-lang").click();
  if (await page.locator("html").getAttribute("lang") !== "om") failures.push("Language toggle did not set document language to Afaan Oromoo");
  const extendedOromo = page.locator("section.rb-card.rb-om.om[lang='om']");
  if (!(await extendedOromo.isVisible())) failures.push("Extended Afaan Oromoo technical notes remain hidden");
  if (!(await page.locator("#simulate label").first().innerText()).includes("Inertia wal-qixa")) failures.push("Simulator input labels are not translated into Afaan Oromoo");
  if (!(await page.locator("#explain table").first().locator("tbody .rb-om").first().isVisible())) failures.push("Four-quadrant table rows are not visible in Afaan Oromoo");
  if (!(await page.locator("#design table tbody .rb-om").first().isVisible())) failures.push("Component-selection table rows are not visible in Afaan Oromoo");
  for (const id of sections) {
    if (!(await page.locator("#" + id + " .rb-om").first().isVisible())) failures.push(id + " section has no visible Afaan Oromoo content");
    if (await page.locator("#" + id + " .rb-en").first().isVisible()) failures.push(id + " English content remains visible in Oromo mode");
  }
  await page.locator("#rb-j").fill("0");
  if (!(await page.locator("#rb-out").innerText()).includes("Galchi daangaa kenname keessatti")) failures.push("Simulator range feedback is not translated into Afaan Oromoo");
  await page.locator("#rb-j").fill("0.8");
  await page.locator("#rb-n").fill("1500");
  await page.locator("#rb-e").fill("65");
  if (!(await page.locator("#rb-out").innerText()).includes("Anniisaa kinetic jalqabaa")) failures.push("Simulator result is not translated into Afaan Oromoo");

  const answers = { rq1: "a", rq2: "b", rq3: "c", rq4: "b" };
  for (const [name, value] of Object.entries(answers)) await page.locator('input[name="' + name + '"][value="' + value + '"]').check();
  await page.locator("#rb-check").click();
  if (!(await page.locator("#rb-score").innerText()).includes("4/4")) failures.push("Quiz did not grade four correct answers");
  if (!(await page.locator("#rf1").innerText()).includes("generator")) failures.push("Oromo quiz feedback lacks the motor-generating explanation");
  await page.locator('input[name="rq2"][value="a"]').check();
  await page.locator("#rb-check").click();
  if (!(await page.locator("#rf2").innerText()).includes("Deebii sirrii: B") || !(await page.locator("#rf2").innerText()).includes("inertia")) failures.push("Incorrect Oromo feedback lacks answer and engineering explanation");
  await page.locator("#rb-lang").click();
  if (await page.locator("html").getAttribute("lang") !== "en") failures.push("Language toggle did not return to English");
  await page.locator('input[name="rq1"][value="a"]').check();
  await page.locator("#rb-check").click();
  if (!(await page.locator("#rf1").innerText()).includes("Correct.") || !(await page.locator("#rf1").innerText()).includes("generator")) failures.push("English quiz feedback lacks explanatory reasoning");

  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const layout = await page.evaluate(() => ({
      width: innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      mobileDiagram: getComputedStyle(document.querySelector(".rb-flow-mobile")).display,
      wideDiagram: getComputedStyle(document.querySelector(".rb-illustration-wide")).display
    }));
    if (layout.documentWidth > layout.width + 2) failures.push("Horizontal overflow at " + width + "px");
    if (width <= 640 && (layout.mobileDiagram === "none" || layout.wideDiagram !== "none")) failures.push("Readable vertical diagram not used at " + width + "px");
    if (width > 640 && (layout.mobileDiagram !== "none" || layout.wideDiagram === "none")) failures.push("Wide diagram not used above 640px");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  if (parseFloat(await page.locator(".rb-flow-node").first().evaluate(el => getComputedStyle(el).fontSize)) < 14) failures.push("Mobile diagram labels must remain at least 14px");

  if (failures.length) {
    console.error("Regenerative lesson checks failed:");
    failures.forEach(item => console.error(" - " + item));
    process.exitCode = 1;
  } else {
    console.log("Regenerative lesson checks passed: bilingual visibility, input bounds, independent energy cases, responsive energy-flow illustration, component/lab/troubleshooting/project coverage, references and explanatory assessment feedback.");
  }
} finally {
  await browser.close();
}
