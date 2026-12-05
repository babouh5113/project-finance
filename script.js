
function arrondiMillimes(x) {
    return Math.round((x + Number.EPSILON) * 1000) / 1000;
}


function formatDT(x) {
    return arrondiMillimes(x).toLocaleString("fr-FR", {
        minimumFractionDigits: 3,
        maximumFractionDigits: 3
    }) + " DT";
}

function formatNombre(x, dec) {
    return x.toLocaleString("fr-FR", { minimumFractionDigits: dec, maximumFractionDigits: dec });
}

function base() {
    return Number(document.querySelector('input[name="base"]:checked').value);
}

function lireNombre(id) {
    const v = document.getElementById(id).value;
    return v === "" ? NaN : Number(v);
}

function afficherErreur(id, message) {
    const el = document.getElementById(id);
    el.textContent = message;
    el.hidden = !message;
}

function carteResultat(libelle, valeur, detail) {
    return `<div class="resultat">
                <div class="libelle">${libelle}</div>
                <div class="valeur">${valeur}</div>
                ${detail ? `<div class="detail">${detail}</div>` : ""}
            </div>`;
}



const Interets = {
    interet:       (C, t, n)  => C * t * n / 100,
    valeurAcquise: (C, t, n)  => C * (1 + t * n / 100),
    capital:       (VA, t, n) => VA / (1 + t * n / 100),
    taux:          (C, VA, n) => 100 * (VA - C) / (C * n),
    duree:         (C, VA, t) => 100 * (VA - C) / (C * t)
};


function dureeEnAnnees(valeur, unite) {
    if (unite === "jours") return valeur / base();
    if (unite === "mois") return valeur / 12;
    return valeur;
}



document.querySelectorAll(".onglet").forEach(bouton => {
    bouton.addEventListener("click", () => {
        document.querySelectorAll(".onglet").forEach(b => b.classList.remove("actif"));
        document.querySelectorAll(".panneau").forEach(p => p.classList.remove("actif"));
        bouton.classList.add("actif");
        document.getElementById(bouton.dataset.cible).classList.add("actif");
    });
});


const champsRequis = {
    interet: ["capital", "taux", "duree"],
    capital: ["va", "taux", "duree"],
    taux:    ["capital", "va", "duree"],
    duree:   ["capital", "va", "taux"]
};

function inconnue() {
    return document.querySelector('input[name="inconnue"]:checked').value;
}

function majChamps() {
    const requis = champsRequis[inconnue()];
    document.querySelectorAll("#form-calcul .champ").forEach(champ => {
        champ.classList.toggle("masque", !requis.includes(champ.dataset.champ));
    });
    document.getElementById("resultat-calcul").hidden = true;
    afficherErreur("erreur-calcul", "");
}

document.querySelectorAll('input[name="inconnue"]').forEach(r => r.addEventListener("change", majChamps));
majChamps();

document.getElementById("form-calcul").addEventListener("submit", e => {
    e.preventDefault();
    const zone = document.getElementById("resultat-calcul");
    zone.hidden = true;

    const type = inconnue();
    const C  = lireNombre("c-capital");
    const VA = lireNombre("c-va");
    const t  = lireNombre("c-taux");
    const n  = dureeEnAnnees(lireNombre("c-duree"), document.getElementById("c-unite").value);

    const valeurs = { capital: C, va: VA, taux: t, duree: n };
    for (const champ of champsRequis[type]) {
        if (!(valeurs[champ] > 0)) {
            afficherErreur("erreur-calcul", "Veuillez remplir tous les champs avec des valeurs strictement positives.");
            return;
        }
    }
    if ((type === "taux" || type === "duree") && VA <= C) {
        afficherErreur("erreur-calcul", "La valeur acquise doit être supérieure au capital placé.");
        return;
    }
    afficherErreur("erreur-calcul", "");

    let html = "";
    if (type === "interet") {
        const I = arrondiMillimes(Interets.interet(C, t, n));
        html += carteResultat("Intérêt produit", formatDT(I), );
        html += carteResultat("Valeur acquise", formatDT(C + I), );
    } else if (type === "capital") {
        const Ci = Interets.capital(VA, t, n);
        html += carteResultat("Capital à placer", formatDT(Ci));
        html += carteResultat("Intérêt produit", formatDT(VA - Ci));
    } else if (type === "taux") {
        const tx = Interets.taux(C, VA, n);
        html += carteResultat("Taux annuel", formatNombre(tx, 4) + " %");
        html += carteResultat("Intérêt produit", formatDT(VA - C));
    } else {
        const na = Interets.duree(C, VA, t);
        html += carteResultat("Durée en années", formatNombre(na, 4) + " an(s)");
        html += carteResultat("Durée en mois", formatNombre(na * 12, 2) + " mois", "");
        html += carteResultat("Durée en jours", formatNombre(Math.round(na * base()), 0) + " jours");
    }
    zone.innerHTML = html;
    zone.hidden = false;
});



let derniereEvolution = null;

document.getElementById("form-evolution").addEventListener("submit", e => {
    e.preventDefault();
    const C  = lireNombre("e-capital");
    const t  = lireNombre("e-taux");
    const nb = lireNombre("e-nb");
    const periode = document.getElementById("e-periode").value;

    if (!(C > 0) || !(t > 0) || !Number.isInteger(nb) || nb < 1 || nb > 120) {
        afficherErreur("erreur-evolution", "Vérifiez les valeurs (nombre de périodes entre 1 et 120).");
        document.getElementById("zone-evolution").hidden = true;
        return;
    }
    afficherErreur("erreur-evolution", "");

    const nPeriode = periode === "mois" ? 1 / 12 : 1;
    const iPeriode = Interets.interet(C, t, nPeriode);  
    const lignes = [];
    for (let p = 1; p <= nb; p++) {
        lignes.push({ p, interet: iPeriode, cumul: iPeriode * p, va: C + iPeriode * p });
    }

    const nom = periode === "mois" ? "Mois" : "Année";
    let html = `<thead><tr><th>${nom}</th><th>Intérêt de la période</th><th>Intérêts cumulés</th><th>Valeur acquise</th></tr></thead><tbody>`;
    lignes.forEach(l => {
        html += `<tr><td>${l.p}</td><td>${formatDT(l.interet)}</td><td>${formatDT(l.cumul)}</td><td>${formatDT(l.va)}</td></tr>`;
    });
    html += `</tbody>`;
    document.getElementById("tableau-evolution").innerHTML = html;
    document.getElementById("zone-evolution").hidden = false;

    derniereEvolution = { C, lignes };
    dessinerGraphique();
});


function dessinerGraphique() {
    if (!derniereEvolution) return;
    const { C, lignes } = derniereEvolution;
    const canvas = document.getElementById("graphique");
    const ratio = window.devicePixelRatio || 1;
    const largeur = canvas.clientWidth;
    const hauteur = 260;
    canvas.width = largeur * ratio;
    canvas.height = hauteur * ratio;
    const ctx = canvas.getContext("2d");
    ctx.scale(ratio, ratio);
    ctx.clearRect(0, 0, largeur, hauteur);

    const marge = { haut: 12, droite: 10, bas: 28, gauche: 70 };
    const zoneL = largeur - marge.gauche - marge.droite;
    const zoneH = hauteur - marge.haut - marge.bas;
    const max = lignes[lignes.length - 1].va * 1.05;
    const y = v => marge.haut + zoneH - (v / max) * zoneH;

    // Grille et graduations
    ctx.font = "11px Segoe UI, Arial, sans-serif";
    ctx.fillStyle = "#5f6676";
    ctx.strokeStyle = "#e3e5ea";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= 4; i++) {
        const v = (max / 4) * i;
        ctx.beginPath();
        ctx.moveTo(marge.gauche, y(v));
        ctx.lineTo(largeur - marge.droite, y(v));
        ctx.stroke();
        ctx.fillText(Math.round(v).toLocaleString("fr-FR"), marge.gauche - 6, y(v));
    }

    // Barres
    const pas = zoneL / lignes.length;
    const larg = Math.max(2, pas * 0.7);
    const etiquetteTous = Math.ceil(lignes.length / 12);
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    lignes.forEach((l, i) => {
        const x = marge.gauche + i * pas + (pas - larg) / 2;
        ctx.fillStyle = "#2f5d9e";
        ctx.fillRect(x, y(C), larg, y(0) - y(C));
        ctx.fillStyle = "#1f8a5b";
        ctx.fillRect(x, y(l.va), larg, y(C) - y(l.va));
        if (i % etiquetteTous === 0 || i === lignes.length - 1) {
            ctx.fillStyle = "#5f6676";
            ctx.fillText(l.p, x + larg / 2, hauteur - marge.bas + 6);
        }
    });
}

window.addEventListener("resize", dessinerGraphique);



const corpsOps = document.querySelector("#table-operations tbody");

function ajouterOperation(date = "", type = "depot", montant = "", ouverture = false) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
        <td><input type="date" class="op-date" value="${date}"></td>
        <td>${ouverture
            ? `<select class="op-type" disabled><option value="ouverture">Ouverture</option></select>`
            : `<select class="op-type">
                   <option value="depot" ${type === "depot" ? "selected" : ""}>Dépôt</option>
                   <option value="retrait" ${type === "retrait" ? "selected" : ""}>Retrait</option>
               </select>`}
        </td>
        <td><input type="number" class="op-montant" min="0" step="0.001" value="${montant}"></td>
        <td>${ouverture ? "" : `<button type="button" class="supprimer" title="Supprimer">×</button>`}</td>`;
    corpsOps.appendChild(tr);
    const btn = tr.querySelector(".supprimer");
    if (btn) btn.addEventListener("click", () => tr.remove());
}


const annee = new Date().getFullYear();
ajouterOperation(`${annee}-01-01`, "ouverture", 1000, true);
ajouterOperation(`${annee}-03-16`, "depot", 500);
ajouterOperation(`${annee}-07-01`, "retrait", 300);
document.getElementById("s-arrete").value = `${annee}-12-31`;

document.getElementById("ajouter-op").addEventListener("click", () => ajouterOperation());


function ecartJours(d1, d2) {
    const [a1, m1, j1] = d1.split("-").map(Number);
    const [a2, m2, j2] = d2.split("-").map(Number);
    return Math.round((Date.UTC(a2, m2 - 1, j2) - Date.UTC(a1, m1 - 1, j1)) / 86400000);
}

function formatDate(d) {
    const [a, m, j] = d.split("-");
    return `${j}/${m}/${a}`;
}

document.getElementById("calculer-epargne").addEventListener("click", () => {
    const zone = document.getElementById("resultat-epargne");
    zone.hidden = true;

    const t = lireNombre("s-taux");
    const arrete = document.getElementById("s-arrete").value;

    const ops = [...corpsOps.querySelectorAll("tr")].map(tr => ({
        date: tr.querySelector(".op-date").value,
        type: tr.querySelector(".op-type").value,
        montant: Number(tr.querySelector(".op-montant").value)
    }));

    // --- Vérifications ---
    if (!(t > 0)) return afficherErreur("erreur-epargne", "Le taux doit être strictement positif.");
    if (!arrete) return afficherErreur("erreur-epargne", "Indiquez la date d'arrêté des comptes.");
    for (const op of ops) {
        if (!op.date) return afficherErreur("erreur-epargne", "Chaque opération doit avoir une date.");
        if (!(op.montant > 0)) return afficherErreur("erreur-epargne", "Chaque montant doit être strictement positif.");
    }
   
    const ouverture = ops[0];
    const autres = ops.slice(1).sort((a, b) => a.date.localeCompare(b.date));
    if (autres.some(op => op.date < ouverture.date))
        return afficherErreur("erreur-epargne", "Aucune opération ne peut précéder l'ouverture du compte.");
    const liste = [ouverture, ...autres];
    if (arrete < liste[liste.length - 1].date)
        return afficherErreur("erreur-epargne", "La date d'arrêté doit être postérieure à la dernière opération.");

  
    let solde = 0, totalNombres = 0, totalInterets = 0;
    const libelles = { ouverture: "Ouverture", depot: "Dépôt", retrait: "Retrait" };
    let html = `<thead><tr><th>Date</th><th>Opération</th><th>Montant</th><th>Solde</th>
                <th>Jours</th><th>Nombres</th><th>Intérêts</th></tr></thead><tbody>`;

    for (let i = 0; i < liste.length; i++) {
        const op = liste[i];
        const montant = arrondiMillimes(op.montant);
        solde = arrondiMillimes(solde + (op.type === "retrait" ? -montant : montant));
        if (solde < 0) {
            return afficherErreur("erreur-epargne",
                `Solde insuffisant pour le retrait du ${formatDate(op.date)}.`);
        }
        const suivante = i < liste.length - 1 ? liste[i + 1].date : arrete;
        const jours = ecartJours(op.date, suivante);
        const nombres = solde * jours;
        const interets = nombres * t / (100 * base());
        totalNombres += nombres;
        totalInterets += interets;

        html += `<tr><td>${formatDate(op.date)}</td><td>${libelles[op.type]}</td>
                 <td>${op.type === "retrait" ? "− " : ""}${formatDT(montant)}</td>
                 <td>${formatDT(solde)}</td><td>${jours}</td>
                 <td>${formatNombre(nombres, 3)}</td><td>${formatDT(interets)}</td></tr>`;
    }
    totalInterets = arrondiMillimes(totalInterets);
    html += `</tbody><tfoot><tr><td colspan="5">Total</td>
             <td>${formatNombre(totalNombres, 3)}</td><td>${formatDT(totalInterets)}</td></tr></tfoot>`;

    afficherErreur("erreur-epargne", "");
    document.getElementById("tableau-epargne").innerHTML = html;
    document.getElementById("synthese-epargne").innerHTML =
        carteResultat("Intérêts acquis", formatDT(totalInterets), `au ${formatDate(arrete)} (base ${base()} j)`) +
        carteResultat("Solde avant intérêts", formatDT(solde), "") +
        carteResultat("Solde après capitalisation", formatDT(solde + totalInterets), "Solde + intérêts");
    zone.hidden = false;
});


document.querySelectorAll('input[name="base"]').forEach(r => r.addEventListener("change", () => {
    document.getElementById("resultat-calcul").hidden = true;
    document.getElementById("resultat-epargne").hidden = true;
}));