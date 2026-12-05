#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifdef _WIN32
#include <windows.h>
#endif

#define MAX_OPS 100

typedef struct {
    int j, m, a;
} Date;

typedef struct {
    Date date;
    char type;        
    double montant;
} Operation;

static int base_annee = 360;   


static double arrondi_millimes(double x)
{
    if (x >= 0) return (long long)(x * 1000.0 + 0.5) / 1000.0;
    return -(long long)(-x * 1000.0 + 0.5) / 1000.0;
}

static void vider_buffer(void)
{
    int c;
    while ((c = getchar()) != '\n' && c != EOF) { }
}

static void pause_ecran(void)
{
    printf("\nAppuyez sur Entrée pour continuer...");
    vider_buffer();
}


static double lire_reel(const char *msg, double min, int strict)
{
    double x;
    int ok;
    for (;;) {
        printf("%s", msg);
        ok = scanf("%lf", &x);
        vider_buffer();
        if (ok == 1 && (strict ? x > min : x >= min)) return x;
        printf("  -> Valeur invalide, recommencez.\n");
    }
}


static int lire_entier(const char *msg, int min, int max)
{
    int x, ok;
    for (;;) {
        printf("%s", msg);
        ok = scanf("%d", &x);
        vider_buffer();
        if (ok == 1 && x >= min && x <= max) return x;
        printf("  -> Choix invalide (entre %d et %d).\n", min, max);
    }
}



static int est_bissextile(int a)
{
    return (a % 4 == 0 && a % 100 != 0) || (a % 400 == 0);
}

static int jours_dans_mois(int m, int a)
{
    static const int j[] = {31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31};
    if (m == 2 && est_bissextile(a)) return 29;
    return j[m - 1];
}

static int date_valide(Date d)
{
    if (d.a < 1900 || d.a > 2200) return 0;
    if (d.m < 1 || d.m > 12) return 0;
    if (d.j < 1 || d.j > jours_dans_mois(d.m, d.a)) return 0;
    return 1;
}


static long jours_absolus(Date d)
{
    long a = d.a, m = d.m;
    if (m <= 2) { a--; m += 12; }
    return 365L * a + a / 4 - a / 100 + a / 400 + (153 * (m - 3) + 2) / 5 + d.j;
}

static long ecart_jours(Date d1, Date d2)
{
    return jours_absolus(d2) - jours_absolus(d1);
}

static Date lire_date(const char *msg)
{
    Date d;
    int ok;
    for (;;) {
        printf("%s (jj/mm/aaaa) : ", msg);
        ok = scanf("%d/%d/%d", &d.j, &d.m, &d.a);
        vider_buffer();
        if (ok == 3 && date_valide(d)) return d;
        printf("  -> Date invalide, recommencez.\n");
    }
}



static double interet_simple(double C, double t, double n)
{
    return C * t * n / 100.0;
}

static double valeur_acquise(double C, double t, double n)
{
    return C + interet_simple(C, t, n);
}

static double capital_initial(double VA, double t, double n)
{
    return VA / (1.0 + t * n / 100.0);
}

static double taux_annuel(double C, double VA, double n)
{
    return 100.0 * (VA - C) / (C * n);
}

static double duree_annees(double C, double VA, double t)
{
    return 100.0 * (VA - C) / (C * t);
}


static double lire_duree_en_annees(void)
{
    double valeur;
    int unite;
    printf("  Unité de la durée : 1) jours   2) mois   3) années\n");
    unite = lire_entier("  Votre choix : ", 1, 3);
    valeur = lire_reel("  Durée : ", 0, 1);
    if (unite == 1) return valeur / base_annee;
    if (unite == 2) return valeur / 12.0;
    return valeur;
}

static void afficher_duree(double n)
{
    printf("  Durée            : %.4f année(s)\n", n);
    printf("                   = %.2f mois\n", n * 12.0);
    printf("                   = %.0f jours (base %d)\n", n * base_annee, base_annee);
}



static void menu_interet(void)
{
    double C, t, n, I;
    printf("\n--- Intérêt simple et valeur acquise ---\n");
    C = lire_reel("  Capital placé (DT) : ", 0, 1);
    t = lire_reel("  Taux annuel (%)    : ", 0, 1);
    n = lire_duree_en_annees();

    I = arrondi_millimes(interet_simple(C, t, n));
    printf("\n  Intérêt produit  : %.3f DT\n", I);
    printf("  Valeur acquise   : %.3f DT\n", arrondi_millimes(valeur_acquise(C, t, n)));
    pause_ecran();
}

static void menu_capital(void)
{
    double VA, t, n, C;
    printf("\n--- Calcul du capital initial ---\n");
    VA = lire_reel("  Valeur acquise souhaitée (DT) : ", 0, 1);
    t  = lire_reel("  Taux annuel (%)               : ", 0, 1);
    n  = lire_duree_en_annees();

    C = capital_initial(VA, t, n);
    printf("\n  Capital à placer : %.3f DT\n", arrondi_millimes(C));
    printf("  Intérêt produit  : %.3f DT\n", arrondi_millimes(VA - C));
    pause_ecran();
}

static void menu_taux(void)
{
    double C, VA, n;
    printf("\n--- Calcul du taux annuel ---\n");
    C  = lire_reel("  Capital placé (DT)   : ", 0, 1);
    do {
        VA = lire_reel("  Valeur acquise (DT)  : ", 0, 1);
        if (VA <= C) printf("  -> La valeur acquise doit être supérieure au capital.\n");
    } while (VA <= C);
    n = lire_duree_en_annees();

    printf("\n  Taux annuel : %.4f %%\n", taux_annuel(C, VA, n));
    pause_ecran();
}

static void menu_duree(void)
{
    double C, VA, t;
    printf("\n--- Calcul de la durée de placement ---\n");
    C  = lire_reel("  Capital placé (DT)   : ", 0, 1);
    do {
        VA = lire_reel("  Valeur acquise (DT)  : ", 0, 1);
        if (VA <= C) printf("  -> La valeur acquise doit être supérieure au capital.\n");
    } while (VA <= C);
    t = lire_reel("  Taux annuel (%)      : ", 0, 1);

    printf("\n");
    afficher_duree(duree_annees(C, VA, t));
    pause_ecran();
}

static void menu_tableau(void)
{
    double C, t, I_periode, cumul = 0;
    int nb, type, p;
    const char *nom;

    printf("\n--- Tableau d'évolution du placement ---\n");
    C = lire_reel("  Capital placé (DT) : ", 0, 1);
    t = lire_reel("  Taux annuel (%)    : ", 0, 1);
    printf("  Périodicité : 1) mensuelle   2) annuelle\n");
    type = lire_entier("  Votre choix : ", 1, 2);
    nb = lire_entier("  Nombre de périodes (1 à 120) : ", 1, 120);

    nom = (type == 1) ? "Mois" : "Année";
    I_periode = interet_simple(C, t, (type == 1) ? 1.0 / 12.0 : 1.0);

    printf("\n  %-7s | %16s | %18s | %18s\n", nom, "Intérêt période", "Intérêts cumulés", "Valeur acquise");
    printf("  --------+------------------+--------------------+-------------------\n");
    for (p = 1; p <= nb; p++) {
        cumul = I_periode * p;   /* intérêts simples : l'intérêt ne produit pas d'intérêt */
        printf("  %-7d | %12.3f DT  | %14.3f DT  | %14.3f DT\n",
               p, arrondi_millimes(I_periode), arrondi_millimes(cumul), arrondi_millimes(C + cumul));
    }
    printf("\n  Remarque : en intérêts simples, l'intérêt de chaque période est constant\n");
    printf("  car il est toujours calculé sur le capital initial.\n");
    pause_ecran();
}


static void menu_compte_epargne(void)
{
    Operation ops[MAX_OPS + 1];
    int nb_ops, i;
    double t, solde = 0, total_nombres = 0, total_interets = 0;
    Date arrete;

    printf("\n--- Simulation d'un compte d'épargne ---\n");
    printf("  (Les opérations doivent être saisies dans l'ordre chronologique.)\n\n");

    ops[0].type = 'O';
    ops[0].date = lire_date("  Date d'ouverture du compte");
    ops[0].montant = arrondi_millimes(lire_reel("  Dépôt initial (DT) : ", 0, 1));
    solde = ops[0].montant;

    t = lire_reel("  Taux annuel de rémunération (%) : ", 0, 1);
    nb_ops = lire_entier("  Nombre d'opérations supplémentaires (0 à 100) : ", 0, MAX_OPS);

    for (i = 1; i <= nb_ops; i++) {
        int choix;
        printf("\n  Opération n°%d\n", i);
        do {
            ops[i].date = lire_date("    Date");
            if (ecart_jours(ops[i - 1].date, ops[i].date) < 0)
                printf("    -> La date doit être postérieure ou égale à l'opération précédente.\n");
        } while (ecart_jours(ops[i - 1].date, ops[i].date) < 0);

        choix = lire_entier("    Type : 1) Dépôt   2) Retrait : ", 1, 2);
        ops[i].type = (choix == 1) ? 'D' : 'R';

        for (;;) {
            ops[i].montant = arrondi_millimes(lire_reel("    Montant (DT) : ", 0, 1));
            if (ops[i].type == 'R' && ops[i].montant > solde + 1e-9) {
                printf("    -> Solde insuffisant (solde actuel : %.3f DT).\n", solde);
                continue;
            }
            break;
        }
        solde += (ops[i].type == 'D') ? ops[i].montant : -ops[i].montant;
    }

    do {
        arrete = lire_date("\n  Date d'arrêté des comptes");
        if (ecart_jours(ops[nb_ops].date, arrete) < 0)
            printf("  -> La date d'arrêté doit être après la dernière opération.\n");
    } while (ecart_jours(ops[nb_ops].date, arrete) < 0);

    /* ---- Calcul et affichage du tableau ---- */
    printf("\n  %-10s | %-10s | %13s | %13s | %6s | %15s | %11s\n",
           "Date", "Opération", "Montant (DT)", "Solde (DT)", "Jours", "Nombres", "Intérêts");
    printf("  -----------+------------+---------------+---------------+--------+-----------------+------------\n");

    solde = 0;
    for (i = 0; i <= nb_ops; i++) {
        Date suivante = (i < nb_ops) ? ops[i + 1].date : arrete;
        long jours = ecart_jours(ops[i].date, suivante);
        double nombres, interets;
        
        const char *libelle = (ops[i].type == 'O') ? "Ouverture " : (ops[i].type == 'D') ? "Dépôt     " : "Retrait   ";

        solde += (ops[i].type == 'R') ? -ops[i].montant : ops[i].montant;
        nombres  = solde * jours;
        interets = nombres * t / (100.0 * base_annee);
        total_nombres  += nombres;
        total_interets += interets;

        printf("  %02d/%02d/%04d | %s | %13.3f | %13.3f | %6ld | %15.3f | %11.3f\n",
               ops[i].date.j, ops[i].date.m, ops[i].date.a, libelle,
               ops[i].montant, solde, jours, nombres, interets);
    }

    total_interets = arrondi_millimes(total_interets);
    printf("\n  Total des nombres         : %.3f\n", total_nombres);
    printf("  Intérêts acquis au %02d/%02d/%04d : %.3f DT\n", arrete.j, arrete.m, arrete.a, total_interets);
    printf("  Solde avant intérêts      : %.3f DT\n", arrondi_millimes(solde));
    printf("  Solde après capitalisation: %.3f DT\n", arrondi_millimes(solde + total_interets));
    pause_ecran();
}

static void menu_base(void)
{
    int choix;
    printf("\n--- Base de calcul (actuelle : %d jours) ---\n", base_annee);
    printf("  1) Année commerciale (360 jours)\n");
    printf("  2) Année civile (365 jours)\n");
    choix = lire_entier("  Votre choix : ", 1, 2);
    base_annee = (choix == 1) ? 360 : 365;
    printf("  Base fixée à %d jours.\n", base_annee);
    pause_ecran();
}


int main(void)
{
    int choix;

#ifdef _WIN32
    SetConsoleOutputCP(CP_UTF8);   
    SetConsoleCP(CP_UTF8);
#endif

    do {
        printf("\n=====================================================\n");
        printf("   INTÉRÊTS SIMPLES — COMPTE D'ÉPARGNE (en DT)\n");
        printf("=====================================================\n");
        printf("  Base de calcul : %d jours\n\n", base_annee);
        printf("  1) Calculer l'intérêt et la valeur acquise\n");
        printf("  2) Calculer le capital initial\n");
        printf("  3) Calculer le taux annuel\n");
        printf("  4) Calculer la durée de placement\n");
        printf("  5) Tableau d'évolution d'un placement\n");
        printf("  6) Simuler un compte d'épargne (dépôts / retraits)\n");
        printf("  7) Changer la base de calcul (360 / 365 jours)\n");
        printf("  0) Quitter\n");
        choix = lire_entier("\n  Votre choix : ", 0, 7);

        switch (choix) {
            case 1: menu_interet();        break;
            case 2: menu_capital();        break;
            case 3: menu_taux();           break;
            case 4: menu_duree();          break;
            case 5: menu_tableau();        break;
            case 6: menu_compte_epargne(); break;
            case 7: menu_base();           break;
            default: printf("\n  Au revoir !\n");
        }
    } while (choix != 0);

    return 0;
}