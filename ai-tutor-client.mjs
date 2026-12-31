import {
      auth, allowAccountCreation, createUserWithEmailAndPassword, signInWithEmailAndPassword,
      signOut, onAuthStateChanged, sendEmailVerification, reload
    } from "./firebase-auth-client.js";

    const copy = {
      en: {
        title:"EME AI Tutor", intro:"Ask engineering questions, request step-by-step calculations, or review a topic.",
        home:"← Back to EME", language:"Afaan Oromoo",
        status:"Sign in with your EME account and verify your email before using the AI Tutor.",
        previewDisabled:"This is a development preview. Live Firebase sign-in and account creation are disabled here.",
        productionDisabled:"The AI Tutor is not activated yet. Sign-in and account creation are disabled until the approved release.",
        welcome:"Welcome! Ask an engineering question, request a worked calculation, or explore a concept step by step.",
        label:"Your engineering question", placeholder:"For example: Explain how a three-phase induction motor works.",
        privacy:"Your recent chat messages are sent to the AI service when you press Send. Do not enter personal or sensitive information.",
        send:"Send", safety:"Learning support only. AI explanations can be wrong. Verify calculations, standards and safety-critical instructions with reliable references and a qualified instructor. Never work on energized equipment.",
        authHeading:"Sign in to use the EME AI Tutor", authHeadingSignedIn:"Your EME AI Tutor account", authChecking:"Checking your EME sign-in session…", authIntro:"Use your EME account. New accounts must verify their email before asking questions.",
        email:"Email", password:"Password", signIn:"Sign in", signUp:"Create account", resend:"Resend verification email", signOut:"Sign out",
        authReady:"Signed in as", verify:"Your email is not verified yet. Check your inbox, then select “I have verified my email” or resend the verification email.",
        refresh:"I have verified my email", verifySent:"Verification email sent. Check your inbox and spam folder.",
        signedOut:"You are signed out.", signedIn:"You are signed in. Your verified email is required to use the Tutor.",
        working:"Checking your EME account…", unavailable:"Authentication is temporarily unavailable. Reload the page and try again.",
        error:"The tutor is not available yet. Please try again later.", sending:"Sending…", connecting:"Connecting to the tutor…",
        genericAuthError:"Could not complete sign-in. Check your email and password and try again.",
        you:"You", assistant:"EME AI Tutor"
      },
      om: {
        title:"Gargaaraa AI Barnootaa EME", intro:"Gaaffii injinariingii gaafadhu, shallaggii tarkaanfii-tarkaanfiin furadhu, ykn mata duree irra deebi'i.",
        home:"← Gara EME deebi'i", language:"English",
        status:"Gargaaraa AI fayyadamuuf herrega EME seeniitii imeelii kee mirkaneessi.",
        previewDisabled:"Kun fuula qormaata misoomaa ti. Seensi Firebase fi herrega uumuu fuula qormaataa kana irratti cufameera.",
        productionDisabled:"Gargaaraan AI ammallee hin banamne. Seenuun fi herrega uumuu hanga yeroo ifatti eeyyamamutti cufameera.",
        welcome:"Baga nagaan dhuftan! Gaaffii injinariingii gaafadhu, shallaggii furmaata qabu gaafadhu, ykn yaad-rimee tokko tarkaanfii-tarkaanfiin qoradhu.",
        label:"Gaaffii injinariingii kee", placeholder:"Fakkeenyaaf: Mootarri induction marsaa sadii akkamitti akka hojjetu ibsi.",
        privacy:"Ergaawwan haasawaa dhiheenyaa yeroo Send cuqaastu gara tajaajila AI ergu. Odeeffannoo dhuunfaa ykn iccitii hin galchin.",
        send:"Ergi", safety:"Deeggarsa barnootaa qofa. Ibsi AI dogoggora qabaachuu danda'a. Shallaggii, istaandaardii fi qajeelfama nageenyaa madda amanamaa fi barsiisaa gahumsa qabuun mirkaneessi. Meeshaa elektirikii humna qabu irratti hin hojjetin.",
        authHeading:"Gargaaraa AI EME fayyadamuuf seeni", authHeadingSignedIn:"Herrega Gargaaraa AI EME", authChecking:"Herrega EME kee mirkaneessaa jira…", authIntro:"Herrega EME kee fayyadami. Herregni haaraan gaaffii gaafachuu dura imeelii mirkaneessuu qaba.",
        email:"Imeelii", password:"Jecha darbii", signIn:"Seeni", signUp:"Herrega uumi", resend:"Imeelii mirkaneessaa irra deebi'i ergi", signOut:"Ba'i",
        authReady:"Seenteetta:", verify:"Imeeliin kee hin mirkanoofne. Sanduuqa imeelii ilaali; booda mirkaneessuu kee haaromsi ykn imeelii irra deebi'ii ergi.",
        refresh:"Imeelii koo mirkaneesseera", verifySent:"Imeeliin mirkaneessaa ergameera. Sanduuqa imeelii fi spam ilaali.",
        signedOut:"Herrega keessaa baateetta.", signedIn:"Seenteetta. Gargaaraa fayyadamuuf imeelii mirkanaa'e barbaachisa.",
        working:"Herrega EME kee mirkaneessaa jira…", unavailable:"Mirkaneessuun yeroo ammaa hin danda'amu. Fuula haaromsiitii irra deebi'i.",
        error:"Gargaaraan ammallee hin hojjetu. Booda irra deebi'i.", sending:"Ergaa jira…", connecting:"Gargaaraa waliin wal qunnamaa jira…",
        genericAuthError:"Seenuun hin milkoofne. Imeelii fi jecha darbii kee mirkaneessi.",
        you:"Ati", assistant:"Gargaaraa AI EME"
      }
    };

    const productionOrigin = "https://electromechanical-engineering.pages.dev";
    const authDisabledMessage = () => window.location.origin === productionOrigin
      ? copy[lang].productionDisabled
      : copy[lang].previewDisabled;

    const $ = id => document.getElementById(id);
    let lang = "en";
    let currentUser = null;
    let authStateReady = false;
    let verifiedUser = null;
    let serverVerifiedUid = null;
    const history = [];

    try { lang = localStorage.getItem("eme-language") === "om" ? "om" : "en"; } catch {}

    function setMessage(message, isError = false) {
      $("authMessage").textContent = message;
      $("authMessage").setAttribute("role", isError ? "alert" : "status");
    }

    function setLanguage(next) {
      lang = next;
      const c = copy[lang];
      document.documentElement.lang = lang;
      $("pageTitle").textContent = c.title;
      $("intro").textContent = c.intro;
      $("homeLink").textContent = c.home;
      $("languageButton").textContent = c.language;
      $("status").textContent = auth ? c.status : authDisabledMessage();
      $("welcome").textContent = c.welcome;
      $("questionLabel").textContent = c.label;
      $("question").placeholder = c.placeholder;
      $("privacyHint").textContent = c.privacy;
      $("sendButton").textContent = c.send;
      $("safetyNote").textContent = c.safety;
      $("authHeading").textContent = !authStateReady ? c.authChecking : currentUser ? c.authHeadingSignedIn : c.authHeading;
      $("authIntro").textContent = auth ? c.authIntro : authDisabledMessage();
      $("authEmail").parentElement.firstChild.textContent = c.email;
      $("authPassword").parentElement.firstChild.textContent = c.password;
      $("signInButton").textContent = c.signIn;
      $("signUpButton").textContent = c.signUp;
      $("resendButton").textContent = c.resend;
      $("signOutButton").textContent = c.signOut;
      $("refreshVerificationButton").textContent = c.refresh;
    }

    function showAuthenticatedState(user) {
      if (!auth) {
        currentUser = null;
        verifiedUser = null;
        $("chatPanel").hidden = true;
        $("authFields").hidden = true;
        $("signInButton").hidden = true;
        $("signUpButton").hidden = true;
        $("resendButton").hidden = true;
        $("signOutButton").hidden = true;
        $("refreshVerificationButton").hidden = true;
        $("authIntro").textContent = authDisabledMessage();
        setMessage(authDisabledMessage());
        return;
      }
      currentUser = user;
      $("authHeading").textContent = user ? copy[lang].authHeadingSignedIn : copy[lang].authHeading;
      if (!user) serverVerifiedUid = null;
      const isVerified = Boolean(user && user.emailVerified);
      verifiedUser = isVerified && serverVerifiedUid === user.uid ? user : null;
      $("chatPanel").hidden = !verifiedUser;
      $("authFields").hidden = Boolean(user);
      $("signInButton").hidden = Boolean(user);
      $("signUpButton").hidden = Boolean(user) || !allowAccountCreation;
      $("resendButton").hidden = !user || isVerified;
      $("signOutButton").hidden = !user;
      $("refreshVerificationButton").hidden = !user || isVerified;
      $("authIntro").textContent = user
        ? (isVerified ? copy[lang].signedIn : copy[lang].verify)
        : copy[lang].authIntro;
      if (user && isVerified && verifiedUser) {
        setMessage(copy[lang].authReady + " " + (user.email || "EME learner") + ".");
      } else if (user && isVerified) {
        setMessage(copy[lang].working);
      } else if (user) {
        setMessage(copy[lang].verify);
      } else {
        setMessage(copy[lang].signedOut);
      }
    }

    async function verifyServerAccount(user) {
      serverVerifiedUid = null;
      verifiedUser = null;
      $("chatPanel").hidden = true;
      if (!user || !user.emailVerified) return;
      setMessage(copy[lang].working);
      let diagnosticStage = "AUTH_CHECK_ID_TOKEN";
      try {
        const token = await user.getIdToken();
        diagnosticStage = "AUTH_CHECK_FETCH";
        const response = await fetch("/api/ai-tutor/auth-check", {
          method: "GET",
          headers: { "Authorization": "Bearer " + token },
          cache: "no-store"
        });
        diagnosticStage = "AUTH_CHECK_RESPONSE";
        const data = await response.json().catch(() => ({}));
        if (!response.ok || data?.verified !== true) {
          serverVerifiedUid = null;
          verifiedUser = null;
          $("chatPanel").hidden = true;
          const serverCode = typeof data?.code === "string" ? data.code : "AUTH_CHECK_HTTP_" + response.status;
          const message = response.status === 401 || response.status === 429
            ? (data?.error || copy[lang].unavailable)
            : copy[lang].unavailable + " (" + serverCode + ")";
          setMessage(message, true);
          return;
        }
        if (auth.currentUser?.uid !== user.uid) return;
        serverVerifiedUid = user.uid;
        showAuthenticatedState(auth.currentUser);
      } catch {
        serverVerifiedUid = null;
        verifiedUser = null;
        $("chatPanel").hidden = true;
        setMessage(copy[lang].unavailable + " (" + diagnosticStage + ")", true);
      }
    }

    async function refreshVerification() {
      if (!currentUser) return;
      try {
        await reload(currentUser);
        showAuthenticatedState(auth.currentUser);
        await verifyServerAccount(auth.currentUser);
      } catch {
        setMessage(copy[lang].unavailable, true);
      }
    }

    $("languageButton").addEventListener("click", () => {
      const next = lang === "en" ? "om" : "en";
      try { localStorage.setItem("eme-language", next); } catch {}
      setLanguage(next);
      if (auth?.currentUser) showAuthenticatedState(auth.currentUser);
    });

    $("signInButton").addEventListener("click", async () => {
      const email = $("authEmail").value.trim();
      const password = $("authPassword").value;
      if (!email || !password) return setMessage(copy[lang].genericAuthError, true);
      $("signInButton").disabled = true;
      try {
        const result = await signInWithEmailAndPassword(auth, email, password);
        await reload(result.user);
        showAuthenticatedState(auth.currentUser);
        await verifyServerAccount(auth.currentUser);
      } catch (error) {
        setMessage(error?.code === "auth/network-request-failed" ? copy[lang].unavailable : copy[lang].genericAuthError, true);
      } finally {
        $("signInButton").disabled = false;
      }
    });

    $("signUpButton").addEventListener("click", async () => {
      if (!allowAccountCreation) return;
      const email = $("authEmail").value.trim();
      const password = $("authPassword").value;
      if (!email || password.length < 6) return setMessage(copy[lang].genericAuthError, true);
      $("signUpButton").disabled = true;
      try {
        const result = await createUserWithEmailAndPassword(auth, email, password);
        await sendEmailVerification(result.user);
        await reload(result.user);
        showAuthenticatedState(auth.currentUser);
        setMessage(copy[lang].verifySent);
      } catch (error) {
        setMessage(error?.code === "auth/network-request-failed" ? copy[lang].unavailable : copy[lang].genericAuthError, true);
      } finally {
        $("signUpButton").disabled = false;
      }
    });

    $("resendButton").addEventListener("click", async () => {
      if (!currentUser) return;
      try {
        await sendEmailVerification(currentUser);
        setMessage(copy[lang].verifySent);
      } catch {
        setMessage(copy[lang].unavailable, true);
      }
    });

    $("refreshVerificationButton").addEventListener("click", refreshVerification);
    $("signOutButton").addEventListener("click", async () => {
      try { serverVerifiedUid = null; await signOut(auth); showAuthenticatedState(null); }
      catch { setMessage(copy[lang].unavailable, true); }
    });

    $("chatForm").addEventListener("submit", async event => {
      event.preventDefault();
      const question = $("question").value.trim();
      if (!question || !verifiedUser) return;
      const button = $("sendButton");
      const userNode = document.createElement("div");
      userNode.className = "message user";
      userNode.textContent = question;
      $("messages").append(userNode);
      history.push({ role: "user", content: question });
      $("question").value = "";
      button.disabled = true;
      button.textContent = copy[lang].sending;
      const reply = document.createElement("div");
      reply.className = "message assistant";
      reply.textContent = copy[lang].connecting;
      $("messages").append(reply);
      $("messages").scrollTop = $("messages").scrollHeight;
      try {
        const token = await verifiedUser.getIdToken();
        let recentMessages = history.slice(-8);
        if (recentMessages[0]?.role !== "user") recentMessages = recentMessages.slice(1);
        const response = await fetch("/api/ai-tutor", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
          body: JSON.stringify({ messages: recentMessages })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || copy[lang].error);
        if (typeof data.answer !== "string" || !data.answer.trim()) throw new Error(copy[lang].error);
        reply.textContent = data.answer;
        history.push({ role: "assistant", content: data.answer });
      } catch (error) {
        reply.textContent = error.message || copy[lang].error;
        history.pop();
      } finally {
        button.disabled = false;
        button.textContent = copy[lang].send;
        $("messages").scrollTop = $("messages").scrollHeight;
      }
    });

    onAuthStateChanged(auth, async user => {
      authStateReady = true;
      if (!user) {
        showAuthenticatedState(null);
        return;
      }
      try {
        await reload(user);
        showAuthenticatedState(auth.currentUser);
        await verifyServerAccount(auth.currentUser);
      } catch {
        showAuthenticatedState(null);
        setMessage(copy[lang].unavailable, true);
      }
    });

    setLanguage(lang);
