
// ==========================================
// LES QUESTIONS
// ==========================================

const questions = [
    { title: "Date de rencontre", type: "date" },
    { title: "Date mise ensemble", type: "date" },
    { title: "Notre musique", type: "music" },
    { title: "Notre meilleur souvenir", type: "text" },
    { title: "Notre pire souvenir", type: "text" },
    { title: "Notre plat", type: "text" },
    { title: "LE souvenir, premier qui vient en tête", type: "text" },
    { title: "L'objet qui te fait penser à moi", type: "text" },
    { title: "L'objet qui te fait penser à nous", type: "text" },
    { title: "Notre photo", type: "photo" },
    { title: "Le mot qui nous décrit", type: "text" },
    { title: "Un film qui nous ressemble ?", type: "text" }
];


// ==========================================
// LES TROIS MUSIQUES
// ==========================================

const musics = [
    {
        id: "music-1",
        title: "Lovesong",
        artist: "Adele",
        cover: "",
        audio: ""
    },
    {
        id: "music-2",
        title: "Marry You",
        artist: "Bruno Mars",
        cover: "",
        audio: ""
    },
    {
        id: "music-3",
        title: "Heaven Knows",
        artist: "54 Ultra",
        cover: "",
        audio: ""
    }
];


// ==========================================
// LES PHOTOS (À PERSONNALISER PLUS TARD)
// ==========================================


const photos = [
    {
        id: "photo-1",
        title: "Photo 1",
        src: "images/photo1.jpg"
    },
    {
        id: "photo-2",
        title: "Photo 2",
        src: "images/photo2.JPEG"
    },
    {
        id: "photo-3",
        title: "Photo 3",
        src: "images/photo3.JPEG"
    }
];



// ==========================================
// SAUVEGARDE DES RÉPONSES
// ==========================================

const storageKey = "notre-histoire-reponses-v1";

let answers = {};
let index = 0;

try {
    answers = JSON.parse(
        localStorage.getItem(storageKey) || "{}"
    ) || {};
} catch {
    answers = {};
}

const $ = id => document.getElementById(id);

function save() {
    try {
        localStorage.setItem(
            storageKey,
            JSON.stringify(answers)
        );
    } catch {
        // Le questionnaire reste utilisable sans sauvegarde.
    }
}


// ==========================================
// RÉCUPÉRATION DES MUSIQUES VIA ITUNES
// ==========================================

async function loadMusic(music) {

    const params = new URLSearchParams({
        term: music.title + " " + music.artist,
        entity: "song",
        country: "FR",
        limit: "25"
    });

    const url = "https://itunes.apple.com/search?" + params;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Catalogue indisponible");
    }

    const data = await response.json();

    const normalize = text =>
        text.toLowerCase().replace(/[^a-z0-9]/g, "");

    const match = data.results.find(track =>
        normalize(track.trackName || "") ===
        normalize(music.title) &&
        normalize(track.artistName || "") ===
        normalize(music.artist)
    );

    if (match) {

        music.cover = match.artworkUrl100
            ? match.artworkUrl100.replace(
                "100x100bb",
                "600x600bb"
            )
            : "";

        music.audio = match.previewUrl || "";

    }
}

const musicReady = Promise.allSettled(
    musics.map(loadMusic)
);


// ==========================================
// GESTION DE LA LECTURE AUDIO
// ==========================================

let playing = null;

function stopMusic() {

    if (playing) {
        playing.pause();
        playing.currentTime = 0;
        playing = null;
    }

}


// ==========================================
// AFFICHAGE DES CARTES MUSICALES
// ==========================================

function musicCards(root, value, loaded = false) {

    const grid = document.createElement("div");
    grid.className = "music-grid";

    if (!loaded && musics.some(m => !m.cover)) {

        musicReady.then(() => {

            if (
                index === 2 &&
                root.contains(grid) &&
                musics.some(m => m.cover || m.audio)
            ) {
                stopMusic();
                root.replaceChildren();

                musicCards(
                    root,
                    answers[index] || "",
                    true
                );
            }

        });

    }

    musics.forEach((music, i) => {

        const card = document.createElement("div");
        card.className = "music-card";

        const label = document.createElement("label");
        label.className = "music-choice";

        // Sélection de la musique

        const radio = document.createElement("input");

        radio.type = "radio";
        radio.name = "choice";
        radio.value = music.id;

        radio.checked =
            value === music.id ||
            value === `Musique ${i + 1} (à remplacer)`;

        radio.onchange = () => {
            answers[index] = music.id;
            save();
        };

        // Pochette carrée

        const cover = document.createElement("span");
        cover.className = "music-cover";

        if (music.cover) {

            const img = document.createElement("img");

            img.src = music.cover;
            img.alt = "Pochette de " + music.title;

            cover.append(img);

        } else {
            cover.textContent = "♫";
        }

        // Petit cœur de sélection

        const heart = document.createElement("span");

        heart.className = "music-heart";
        heart.textContent = "♥";

        cover.append(heart);

        // Titre et artiste

        const title = document.createElement("strong");
        title.textContent = music.title;

        const artist = document.createElement("small");
        artist.textContent = music.artist;

        label.append(radio, cover, title, artist);

        card.append(label);

        // Bouton de lecture

        const play = document.createElement("button");

        play.type = "button";
        play.className = "music-play";
        play.textContent = "▶ Écouter";
        play.disabled = !music.audio;

        if (music.audio) {

            const audio = new Audio(music.audio);

            audio.preload = "none";

            const start = () => {

                if (playing === audio && !audio.paused) {
                    return;
                }

                stopMusic();

                playing = audio;

                audio.play().catch(() => {

                    if (playing === audio) {
                        playing = null;
                    }

                });

            };

            audio.onplay = () => {
                play.textContent = "Ⅱ Pause";
            };

            audio.onpause = () => {
                play.textContent = "▶ Écouter";
            };

            audio.onended = () => {
                play.textContent = "▶ Écouter";

                if (playing === audio) {
                    playing = null;
                }
            };

            // Lecture manuelle sur téléphone

            play.onclick = () => {

                if (playing === audio && !audio.paused) {
                    stopMusic();
                } else {
                    start();
                }

            };

            // Lecture au survol sur ordinateur

            card.addEventListener("pointerenter", event => {

                if (event.pointerType === "mouse") {
                    start();
                }

            });

            // Arrêt lorsque la souris quitte la carte

            card.addEventListener("pointerleave", event => {

                if (
                    event.pointerType === "mouse" &&
                    playing === audio
                ) {
                    stopMusic();
                }

            });

        }

        card.append(play);
        grid.append(card);

    });

    root.append(grid);

    const note = document.createElement("p");

    note.className = "note";

    note.textContent =
        "Survole une pochette pour écouter la musique. " +
        "Tu peux aussi utiliser le bouton Écouter. " +
        "Clique sur ta préférée pour la choisir ♡";

    root.append(note);

}


// ==========================================
// NAVIGATION ENTRE LES PAGES
// ==========================================

function show(id) {

    ["welcome", "quiz", "result"].forEach(page => {

        $(page).classList.toggle("hidden", page !== id);

    });

    window.scrollTo(0, 0);

}


// ==========================================
// AFFICHAGE DES QUESTIONS
// ==========================================

function render() {

    stopMusic();

    const question = questions[index];

    $("counter").textContent =
        `Question ${index + 1} sur ${questions.length}`;

    $("progress").style.width =
        `${(index + 1) / questions.length * 100}%`;

    $("question").textContent = question.title;

    const root = $("answer");

    root.replaceChildren();

    const value = answers[index] || "";

    // QUESTIONS AVEC UNE DATE

    if (question.type === "date") {

        const input = document.createElement("input");

        input.type = "date";
        input.value = value;

        input.setAttribute("aria-label", question.title);

        input.oninput = () => {

            answers[index] = input.value;
            save();

        };

        root.append(input);

    }

    // QUESTIONS AVEC DU TEXTE LIBRE

    else if (question.type === "text") {

        const input = document.createElement("textarea");

        input.placeholder =
            "Écris ce qui te vient en tête…";

        input.value = value;

        input.setAttribute("aria-label", question.title);

        input.oninput = () => {

            answers[index] = input.value;
            save();

        };

        root.append(input);

    }

    // QUESTION MUSICALE

    else if (question.type === "music") {

        musicCards(root, value);

    }

    // QUESTION AVEC LES TROIS PHOTOS


    else if (question.type === "photo") {

        const wrapper = document.createElement("div");
        wrapper.className = "photo-grid";

        photos.forEach(photo => {

            const label = document.createElement("label");
            label.className = "photo-card";

            // Sélection de la photo

            const radio = document.createElement("input");

            radio.type = "radio";
            radio.name = "choice";
            radio.value = photo.id;
            radio.checked = value === photo.id;

            radio.onchange = () => {

                answers[index] = photo.id;
                save();

            };

            // Cadre carré de la photo

            const frame = document.createElement("span");
            frame.className = "photo-frame";

            // Affichage de la photo

            const img = document.createElement("img");

            img.src = photo.src;
            img.alt = photo.title;

            // Petit cœur de sélection

            const heart = document.createElement("span");

            heart.className = "photo-heart";
            heart.textContent = "♥";

            // Titre sous la photo

            const title = document.createElement("strong");

            title.className = "photo-title";
            title.textContent = photo.title;

            frame.append(img, heart);
            label.append(radio, frame, title);
            wrapper.append(label);

        });

        root.append(wrapper);

        const note = document.createElement("p");

        note.className = "note";

        note.textContent =
            "Choisis celle qui représente le mieux notre histoire ♡";

        root.append(note);

    }


    // Boutons de navigation

    $("prev").disabled = index === 0;

    $("next").textContent =
        index === questions.length - 1
            ? "Voir mes réponses ♡"
            : "Suivant →";

    show("quiz");

}


// ==========================================
// FORMAT DES DATES
// ==========================================

function dateText(value) {

    if (!value) {
        return "Non renseigné";
    }

    const [year, month, day] = value.split("-");

    return `${day}/${month}/${year}`;

}


// ==========================================
// RÉCAPITULATIF FINAL
// ==========================================


function summary() {

    stopMusic();

    const root = $("summary");

    root.replaceChildren();

    questions.forEach((question, i) => {

        const entry = document.createElement("div");

        entry.className = "entry";

        const title = document.createElement("h3");

        title.textContent = `${i + 1}. ${question.title}`;

        const content = document.createElement("p");

        const value = answers[i];

        content.textContent =
            question.type === "date"
                ? dateText(value)
                : value || "Non renseigné";

        entry.append(title, content);


        // Ajouter le titre et la pochette musicale

        if (question.type === "music") {

            const music = musics.find((m, j) =>
                m.id === value ||
                value === `Musique ${j + 1} (à remplacer)`
            );

            if (music) {

                content.textContent =
                    `${music.title} — ${music.artist}`;

                if (music.cover) {

                    const img = document.createElement("img");

                    img.className = "summary-cover";
                    img.src = music.cover;
                    img.alt = `Pochette de ${music.title}`;

                    entry.append(img);

                }

            }

        }


        // Ajouter la photo choisie au récapitulatif

        if (question.type === "photo") {

            const photo = photos.find(p => p.id === value);

            if (photo) {

                content.textContent = photo.title;

                const img = document.createElement("img");

                img.src = photo.src;
                img.alt = photo.title;
                img.className = "summary-photo";

                entry.append(img);

            } else {

                content.textContent = "Non renseigné";

            }

        }


        root.append(entry);

    });

    show("result");

}



// ==========================================
// BOUTONS
// ==========================================

// Commencer le questionnaire

$("start").onclick = () => {

    index = 0;
    render();

};

// Question précédente

$("prev").onclick = () => {

    if (index > 0) {
        index--;
        render();
    }

};

// Question suivante

$("next").onclick = () => {

    if (index < questions.length - 1) {

        index++;
        render();

    } else {

        summary();

    }

};

// Modifier ses réponses

$("edit").onclick = () => {

    index = questions.length - 1;
    render();

};

// Télécharger le récapitulatif en PDF

$("download").onclick = () => {

    window.print();

};

// Arrêter la musique lorsque l'on quitte la page

window.addEventListener("pagehide", stopMusic);

document.addEventListener("visibilitychange", () => {

    if (document.hidden) {
        stopMusic();
    }

});
