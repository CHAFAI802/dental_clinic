import { useEffect, useState } from 'react'

import { apiDownload, apiGet } from '../../api/client.js'
import { useAuth } from '../../context/AuthContext.jsx'

const DOCUMENTS = {
  pdf: {
    endpoint: '/user-guide/pdf/',
    filename: 'guide-utilisateur-dental-clinic.pdf',
    label: 'PDF',
  },
  docx: {
    endpoint: '/user-guide/docx/',
    filename: 'guide-utilisateur-dental-clinic.docx',
    label: 'Word',
  },
}

const GUIDE_SECTIONS = [
  {
    id: 'demarrer',
    title: '1. Commencer avec Dental Clinic',
    blocks: [
      { type: 'p', text: 'Dental Clinic centralise le suivi des patients, les rendez-vous, les actes cliniques, les ordonnances, la facturation, les encaissements, les documents et le stock. Les modules proposés dans le tableau de bord dépendent du rôle du compte connecté.' },
      { type: 'p', text: 'Connectez-vous avec votre adresse e-mail et votre mot de passe. Ces identifiants vous sont communiqués lors de la création de votre compte par l’administration du cabinet. Les comptes inactifs ou supprimés ne peuvent pas accéder normalement à l’application. Utilisez toujours votre propre compte : les opérations sensibles doivent conserver leur véritable auteur.' },
      { type: 'callout', text: 'Une fonctionnalité visible dans le menu ne donne pas automatiquement tous les droits sur les données. Le backend vérifie les permissions à chaque opération.' },
      { type: 'h', text: 'Rôles principaux' },
      { type: 'table', headers: ['Rôle', 'Utilisation principale'], rows: [
        ['Super administrateur', 'Administration générale, utilisateurs, audit, paramètres et accès transversal selon les permissions.'],
        ['Administrateur', 'Comptes, catalogue et tarifs, paramètres, échéances des factures, référentiels et fonctions administratives.'],
        ['Dentiste', 'Patients rattachés, rendez-vous personnels, dossier clinique, actes, traitements et ordonnances.'],
        ['Réceptionniste', 'Dossiers administratifs, rendez-vous, confirmation des demandes et opérations de stock autorisées.'],
        ['Comptable', 'Paiements, méthodes de paiement, consultation des factures, avoirs et opérations de stock autorisées.'],
        ['Assistant dentaire', 'Accès limité aux ressources cliniques et documents des patients qui lui sont rattachés.'],
      ] },
      { type: 'p', text: 'La navigation principale contient le lien Documentation pour tout utilisateur connecté. La page et les fichiers téléchargeables sont réservés aux utilisateurs authentifiés.' },
    ],
  },
  {
    id: 'patients',
    title: '2. Créer et gérer un patient',
    blocks: [
      { type: 'steps', items: [
        'Ouvrir le module Patients.',
        'Rechercher le patient avant de créer une nouvelle fiche afin d’éviter les doublons.',
        'Pour une nouvelle fiche, renseigner les informations d’identité et de contact demandées. Le numéro de téléphone est requis dans le modèle patient.',
        'Enregistrer la fiche. Le serveur attribue automatiquement un code patient unique de la forme PAT-… ; ce code ne doit pas être saisi manuellement.',
        'Vérifier les coordonnées et les informations médicales avant toute consultation ou intervention.',
      ] },
      { type: 'p', text: 'Le dossier peut contenir les coordonnées, informations d’assurance, contact d’urgence, groupe sanguin, poids, taille, tabagisme, grossesse, résumé médical, allergies, antécédents, médicaments, notes, pièces jointes et consentements selon les écrans et droits activés.' },
      { type: 'h', text: 'Dossier clinique du dentiste' },
      { type: 'p', text: 'Le dentiste accède aux patients qui lui sont rattachés par un rendez-vous non supprimé ou un traitement non supprimé. Le dossier comporte les espaces Vue d’ensemble, Allergies, Antécédents, Consultations / actes et Ordonnances.' },
      { type: 'callout', text: 'Avant de créer un acte ou une ordonnance, confirmer l’identité du patient et le rendez-vous correspondant. Le serveur refuse une opération lorsque le patient ne correspond pas au patient du rendez-vous.' },
    ],
  },
  {
    id: 'rendez-vous',
    title: '3. Gérer les rendez-vous',
    blocks: [
      { type: 'h', text: 'Demande de rendez-vous' },
      { type: 'p', text: 'Une demande en ligne peut concerner un nouveau patient ou un patient existant. Pour un patient existant, le code patient est prioritaire. Sans code, l’application recherche une correspondance à partir des informations communiquées et refuse les cas ambigus. Une nouvelle demande crée un rendez-vous au statut pending. La date de début doit être future.' },
      { type: 'h', text: 'Confirmer une demande à l’accueil' },
      { type: 'steps', items: [
        'Ouvrir le module Rendez-vous avec un compte autorisé.',
        'Repérer le rendez-vous pending et vérifier le patient, le praticien, la date, l’heure et le motif.',
        'Cliquer sur Valider. L’action de confirmation dédiée est réservée à la réceptionniste.',
        'Vérifier que le statut devient confirmed. La date et l’utilisateur de confirmation sont enregistrés et une notification de confirmation est déclenchée.',
      ] },
      { type: 'p', text: 'Un rendez-vous dont l’heure de début est déjà passée ne peut pas être confirmé par cette action. Seuls les rendez-vous pending peuvent être validés.' },
      { type: 'h', text: 'Règles de planning et statuts' },
      { type: 'p', text: 'Le praticien doit être un compte ayant le rôle dentiste. L’heure de fin doit être postérieure à l’heure de début. Deux rendez-vous non supprimés ne peuvent pas se chevaucher pour le même praticien ni pour la même salle. La capacité d’une salle doit être au moins égale à un.' },
      { type: 'table', headers: ['Statut', 'Signification'], rows: [
        ['pending', 'Demande reçue, en attente de confirmation.'],
        ['confirmed', 'Rendez-vous confirmé et planifié.'],
        ['completed', 'Séance terminée.'],
        ['cancelled', 'Rendez-vous annulé.'],
        ['no_show', 'Patient absent.'],
      ] },
      { type: 'p', text: 'Les changements de statut sont contrôlés et inscrits dans l’historique AppointmentStatusLog. Un changement manuel exige un utilisateur identifié. Depuis la liste, Ouvrir le dossier conduit à la fiche du patient, et non à une fiche portant l’identifiant du rendez-vous.' },
      { type: 'h', text: 'Clôture automatique' },
      { type: 'p', text: 'À l’heure de fin du créneau, le mécanisme de clôture peut faire passer un rendez-vous confirmed à completed. Les rendez-vous futurs, annulés, déjà terminés ou supprimés sont ignorés. La transition automatique est journalisée sans attribuer l’action à un dentiste fictif.' },
    ],
  },
  {
    id: 'actes',
    title: '4. Enregistrer un soin ou un traitement',
    blocks: [
      { type: 'steps', items: [
        'Ouvrir le dossier du patient depuis Patients ou depuis un rendez-vous confirmé.',
        'Dans Consultations / actes, choisir le rendez-vous confirmé correspondant à la séance.',
        'Si plusieurs rendez-vous confirmés existent pour ce patient, sélectionner explicitement le bon rendez-vous ; l’application ne choisit pas arbitrairement le premier.',
        'Choisir une prestation active dans le catalogue et saisir la quantité demandée.',
        'Enregistrer l’acte puis vérifier sa présence dans le dossier et la mise à jour de la facturation.',
      ] },
      { type: 'p', text: 'La création d’un traitement est réservée au dentiste. Le rendez-vous doit appartenir au dentiste connecté, être au statut confirmed et l’heure actuelle doit être comprise dans l’intervalle [début, fin[. Une prestation inactive est refusée et la quantité doit être strictement positive.' },
      { type: 'p', text: 'Le traitement est rattaché au patient, au dentiste, au rendez-vous et à la prestation. Il peut également être lié à un plan de traitement. Le patient du traitement doit être le même que celui du rendez-vous.' },
      { type: 'callout', text: 'Enregistrer un acte ne clôture pas immédiatement le rendez-vous. Plusieurs prestations peuvent être enregistrées pendant une même séance.' },
    ],
  },
  {
    id: 'ordonnances',
    title: '5. Créer et générer une ordonnance',
    blocks: [
      { type: 'h', text: 'Conditions préalables' },
      { type: 'p', text: 'La génération depuis le dossier dentiste exige un patient rattaché au dentiste, un rendez-vous confirmé pour ce patient, un rendez-vous affecté au dentiste connecté et une heure actuelle comprise dans le créneau. Le modèle DOCX doit être actif et approuvé.' },
      { type: 'p', text: 'Si aucun modèle approuvé n’est disponible, contacter l’administrateur afin qu’il charge, valide et approuve un modèle Word. Le dentiste ne contourne pas cette exigence avec une création libre.' },
      { type: 'h', text: 'Procédure dans le dossier patient' },
      { type: 'steps', items: [
        'Ouvrir le dossier patient, puis l’espace Ordonnances.',
        'Sélectionner un modèle Word actif et approuvé.',
        'Choisir le rendez-vous de la séance. S’il y en a plusieurs, choisir celui qui correspond à la consultation.',
        'Ajouter au moins un médicament et renseigner Médicament, Dosage, Fréquence, Voie et Début. La date de fin est facultative, mais ne peut pas précéder la date de début.',
        'Ajouter les notes nécessaires et vérifier les médicaments existants proposés dans le dossier.',
        'Cliquer sur Générer et attendre le résultat confirmé par le backend.',
        'Ouvrir le véritable fichier Word généré par le serveur, puis le vérifier avant impression ou archivage.',
      ] },
      { type: 'p', text: 'Les médicaments sont enregistrés dans le dossier patient et liés au dentiste connecté. Le backend vérifie que chaque médicament transmis appartient au patient et a été prescrit par ce dentiste. Une ligne existante peut être réutilisée ; une ligne modifiée est mise à jour, et une nouvelle ligne est enregistrée avant la génération.' },
      { type: 'h', text: 'Document généré et contrôle du modèle' },
      { type: 'p', text: 'L’ordonnance est liée au patient, au dentiste, au rendez-vous et au modèle de document. Les données des médicaments sont conservées dans un instantané. Le DOCX est rendu côté backend ; il ne s’agit pas d’une reconstruction HTML du document médical.' },
      { type: 'p', text: 'Le fichier source du modèle est vérifié : le modèle doit être actif et approuvé, le fichier doit être disponible et son empreinte SHA-256 doit correspondre à celle enregistrée lors de l’approbation. Une modification du fichier source impose une nouvelle validation et approbation.' },
      { type: 'h', text: 'Règle de facturation de l’acte PRESC' },
      { type: 'p', text: 'La génération ne crée pas immédiatement une facture. Elle rattache l’acte technique PRESC à la séance lorsque celle-ci ne comporte pas déjà de prestation dentaire. Si un acte dentaire existe, aucun traitement PRESC supplémentaire n’est ajouté.' },
      { type: 'p', text: 'À la clôture du rendez-vous, PRESC est facturé uniquement si une ordonnance existe et qu’aucune prestation dentaire n’a été réalisée pendant cette séance. La quantité facturée est 1 et la création de la ligne est idempotente. Une séance comportant un acte dentaire ne reçoit pas de ligne PRESC additionnelle.' },
      { type: 'callout', text: 'Le moteur historique de génération d’ordonnance DOCX et le moteur générique de documents dynamiques sont deux circuits distincts. Leurs modèles et règles de validation ne sont pas interchangeables.' },
    ],
  },
  {
    id: 'factures',
    title: '6. Comprendre les factures',
    blocks: [
      { type: 'h', text: 'Création et regroupement automatique' },
      { type: 'p', text: 'L’API Factures n’expose pas de création ou suppression manuelle de facture. Lorsqu’une ligne de facture est créée à partir d’un traitement, le backend retrouve ou crée la facture appropriée. Tous les traitements liés au même rendez-vous doivent être regroupés sur une même facture : une facture par rendez-vous.' },
      { type: 'p', text: 'Une facture existante est réutilisée. Fournir une autre facture ne permet pas de contourner le regroupement. Si les traitements d’un rendez-vous sont déjà répartis sur plusieurs factures, l’ajout d’une nouvelle ligne est bloqué pour préserver la cohérence. Un traitement sans rendez-vous peut déclencher une facture distincte. Une facture archivée ne peut pas recevoir de nouvelle ligne.' },
      { type: 'h', text: 'Configurer le catalogue et les tarifs' },
      { type: 'steps', items: [
        'L’administrateur crée une catégorie de prestation.',
        'Il crée une prestation avec un code métier unique, un libellé et un état actif ou inactif.',
        'Il crée un tarif avec son montant, son taux de taxe et sa date d’entrée en vigueur.',
        'À la facturation, le backend sélectionne le tarif dont la date d’effet est la plus récente parmi celles qui ne dépassent pas la date du traitement.',
        'Le prix unitaire et le taux de taxe sont copiés dans la ligne de facture afin de conserver l’historique du prix facturé.',
      ] },
      { type: 'h', text: 'Calculs' },
      { type: 'table', headers: ['Élément', 'Calcul'], rows: [
        ['Sous-total d’une ligne', 'Quantité × prix unitaire.'],
        ['Taxe d’une ligne', 'Sous-total × taux de taxe ÷ 100.'],
        ['Total d’une ligne', 'Sous-total + taxe.'],
        ['Solde dû', 'Total facture − avoirs − paiements.'],
      ] },
      { type: 'p', text: 'Les montants sont arrondis à deux décimales. Les totaux sont recalculés à partir des lignes, paiements et avoirs, et non saisis directement dans la facture.' },
      { type: 'h', text: 'Référence, statut et consultation' },
      { type: 'p', text: 'La référence est générée automatiquement par année (par exemple A0001/2026). Un verrou PostgreSQL protège la génération concurrente des références. Les statuts possibles sont draft, issued et completed. Une facture non soldée reste généralement issued ; elle passe à completed lorsque son total est non nul et que son solde atteint zéro.' },
      { type: 'steps', items: [
        'Ouvrir Facturation puis Factures.',
        'Rechercher par référence, patient, statut ou montant.',
        'Sélectionner une facture pour afficher ses lignes, paiements et avoirs associés.',
        'Contrôler le total, le montant payé, le montant crédité et le solde dû.',
      ] },
      { type: 'p', text: 'Le rôle administrateur peut modifier la date d’échéance et les notes. Les autres rôles autorisés consultent la facture sans modifier ses montants. Les lignes sont consultables par plusieurs rôles ; leur création et modification API sont réservées au dentiste, et leur suppression est refusée par la permission dédiée.' },
    ],
  },
  {
    id: 'paiements',
    title: '7. Enregistrer un paiement',
    blocks: [
      { type: 'h', text: 'Méthodes de paiement' },
      { type: 'p', text: 'Les méthodes de paiement sont des références configurables (nom, fournisseur, détails, état actif/inactif). Elles sont gérées par les rôles comptable ou administrateur selon la permission API. Sélectionner une méthode reconnue par la clinique.' },
      { type: 'h', text: 'Procédure d’encaissement' },
      { type: 'steps', items: [
        'Ouvrir Facturation puis Paiements.',
        'Dans Enregistrer un paiement, sélectionner une facture dont le solde dû est positif.',
        'Contrôler le patient et le solde restant.',
        'Saisir un montant strictement positif, inférieur ou égal au solde.',
        'Choisir la méthode de paiement et saisir, si disponible, la référence de transaction ou de reçu.',
        'La date et l’heure sont facultatives ; sans valeur, le serveur utilise l’heure courante.',
        'Enregistrer le paiement, puis vérifier son apparition dans l’historique et la diminution du solde de la facture.',
      ] },
      { type: 'p', text: 'Le formulaire est disponible aux rôles super administrateur, administrateur et comptable. Le backend refuse un montant nul ou négatif, un montant supérieur au solde ou un patient différent de celui de la facture.' },
      { type: 'h', text: 'Paiement partiel et solde' },
      { type: 'p', text: 'Un paiement partiel est possible. Le solde diminue du montant encaissé et plusieurs paiements successifs peuvent solder la facture. Lorsque le solde atteint zéro, la facture passe à completed si son total est non nul. Le statut d’un paiement enregistré est completed.' },
      { type: 'p', text: 'Le backend verrouille la facture dans une transaction, enregistre le paiement puis recalcule les totaux. Un paiement ne peut pas être transféré vers une autre facture lors d’une modification.' },
      { type: 'h', text: 'Suppression d’un paiement' },
      { type: 'p', text: 'L’écran propose une suppression avec confirmation. La suppression recalcule la facture et peut réaugmenter son solde. Elle doit être réservée à la correction d’une erreur réelle et suivre les règles comptables de la clinique.' },
    ],
  },
  {
    id: 'avoirs-devis',
    title: '8. Avoirs et devis',
    blocks: [
      { type: 'h', text: 'Avoirs' },
      { type: 'p', text: 'Un avoir est rattaché à une facture, possède une date, un montant strictement positif, un motif obligatoire et un créateur. Son montant ne peut pas dépasser le montant encore disponible après prise en compte des avoirs précédents et des paiements. L’avoir diminue le solde dû.' },
      { type: 'p', text: 'La gestion des avoirs est réservée aux rôles comptable ou administrateur. Les avoirs associés peuvent être consultés dans le détail d’une facture.' },
      { type: 'h', text: 'Devis' },
      { type: 'p', text: 'Le modèle de devis contient un patient, un créateur, un validateur éventuel, une date de validité, un total, une taxe, une référence, des notes et un lien facultatif vers un plan de traitement. Les montants ne peuvent pas être négatifs et la taxe ne peut pas dépasser le total.' },
      { type: 'callout', text: 'L’API expose les devis, mais le tableau de bord examiné ne comporte pas encore d’écran React dédié à leur création et validation. Ne pas supposer qu’un parcours utilisateur complet est disponible.' },
    ],
  },
  {
    id: 'documents',
    title: '9. Documents et modèles Word',
    blocks: [
      { type: 'p', text: 'Cette section explique comment créer un modèle Word DOCX dynamique, insérer les variables disponibles et générer des documents à partir des données enregistrées dans Dental Clinic. La gestion des modèles est réservée aux administrateurs et super administrateurs.' },

      { type: 'h', text: '1. Comprendre le fonctionnement des modèles' },
      { type: 'p', text: 'Un modèle Word est un document préparé dans Microsoft Word ou LibreOffice. Il contient la mise en page souhaitée : logo, coordonnées de la clinique, titres, paragraphes, tableaux, signatures et emplacements des données. Les emplacements variables sont écrits avec une syntaxe particulière, par exemple {{ invoice.reference_number }}. Au moment de la génération, le serveur remplace ces emplacements par les valeurs réelles de la facture, du paiement ou du stock sélectionné.' },
      { type: 'p', text: 'Le fichier DOCX constitue le modèle visuel. La configuration documentaire indique au serveur quel type de données il doit utiliser. Le catalogue affiché dans le formulaire indique les variables réellement autorisées pour ce type.' },
      { type: 'callout', text: 'Il ne faut pas inventer le nom d’une variable. Utilisez exactement les identifiants affichés dans le catalogue. Une variable inconnue ou non exposée par le backend entraîne le refus de validation.' },

      { type: 'h', text: '2. Créer un modèle dans Dental Clinic' },
      { type: 'steps', items: [
        'Ouvrir le module Documents, puis choisir Créer un modèle.',
        'Saisir un nom explicite, par exemple « Facture standard » ou « Reçu de paiement ». Le nom est obligatoire.',
        'Renseigner une description permettant de reconnaître l’usage du modèle. Ce champ est facultatif.',
        'Dans Structure documentaire, choisir le type correspondant au document à produire : Facture, Reçu de paiement ou Suivi de stock.',
        'Attendre le chargement du catalogue. Le formulaire affiche les variables autorisées et les collections disponibles pour le type sélectionné.',
        'Préparer le document dans Word ou LibreOffice en utilisant les variables du catalogue, puis enregistrer le fichier au format DOCX.',
        'Téléverser le fichier DOCX dans le formulaire. Le fichier est facultatif lors de l’enregistrement initial, mais indispensable pour valider, approuver et générer un document.',
        'Laisser le modèle actif si celui-ci doit être proposé aux utilisateurs autorisés, puis cliquer sur Enregistrer.'
      ] },
      { type: 'p', text: 'Le choix du type renseigne automatiquement la configuration technique nécessaire : version 1, type documentaire, modèle racine et nom racine. Il n’est pas nécessaire de construire manuellement cette configuration pour un modèle standard.' },

      { type: 'h', text: '3. Insérer une variable dans le document Word' },
      { type: 'steps', items: [
        'Ouvrir le document DOCX dans Word ou LibreOffice.',
        'Placer le curseur à l’endroit où la donnée doit apparaître.',
        'Copier le nom exact de la variable depuis le catalogue affiché dans Dental Clinic.',
        'Insérer ce nom entre deux doubles accolades, en respectant la syntaxe {{ nom.de.la.variable }}.',
        'Répéter l’opération pour chaque donnée nécessaire au document.',
        'Enregistrer le fichier au format DOCX avant de le téléverser.'
      ] },
      { type: 'table', headers: ['Écriture dans Word', 'Résultat attendu'], rows: [
        ['{{ invoice.reference_number }}', 'Référence de la facture sélectionnée.'],
        ['{{ invoice.patient.first_name }}', 'Prénom du patient associé à la facture.'],
        ['{{ invoice.total_amount }}', 'Montant total de la facture.'],
        ['{{ payment.amount }}', 'Montant du paiement sélectionné.'],
        ['{{ inventory.name }}', 'Nom de la famille de stock sélectionnée.'],
        ['{{ item.stock_quantity }}', 'Quantité actuelle de l’article dans la ligne répétée du tableau.']
      ] },
      { type: 'callout', text: 'Les doubles accolades sont obligatoires. Écrivez par exemple {{ invoice.total_amount }} et non invoice.total_amount, { invoice.total_amount } ou [invoice.total_amount]. Le nom situé entre les accolades doit correspondre exactement au catalogue.' },

      { type: 'h', text: '4. Catalogue des variables : facture' },
      { type: 'p', text: 'Pour un modèle de type Facture, le nom racine est invoice et le modèle de données est billing.Invoice. Les variables suivantes sont exposées par le catalogue.' },
      { type: 'table', headers: ['Variable à insérer', 'Donnée correspondante'], rows: [
        ['{{ invoice.reference_number }}', 'Référence de la facture.'],
        ['{{ invoice.issued_at }}', 'Date d’émission.'],
        ['{{ invoice.due_date }}', 'Date d’échéance.'],
        ['{{ invoice.status }}', 'Statut de la facture.'],
        ['{{ invoice.subtotal }}', 'Sous-total.'],
        ['{{ invoice.tax_amount }}', 'Montant total des taxes.'],
        ['{{ invoice.total_amount }}', 'Montant total.'],
        ['{{ invoice.paid_amount }}', 'Montant payé.'],
        ['{{ invoice.balance_due }}', 'Solde restant dû.'],
        ['{{ invoice.notes }}', 'Notes de la facture.']
      ] },
      { type: 'h', text: 'Données du patient associées à la facture' },
      { type: 'table', headers: ['Variable à insérer', 'Donnée correspondante'], rows: [
        ['{{ invoice.patient.first_name }}', 'Prénom.'],
        ['{{ invoice.patient.middle_name }}', 'Deuxième prénom.'],
        ['{{ invoice.patient.last_name }}', 'Nom.'],
        ['{{ invoice.patient.birthdate }}', 'Date de naissance.'],
        ['{{ invoice.patient.patient_code }}', 'Code patient.'],
        ['{{ invoice.patient.phone }}', 'Téléphone.'],
        ['{{ invoice.patient.address }}', 'Adresse.'],
        ['{{ invoice.patient.city }}', 'Ville.']
      ] },
      { type: 'h', text: 'Lignes de facture : collection invoice.lines' },
      { type: 'p', text: 'Une facture peut contenir plusieurs lignes. Le catalogue expose la collection invoice.lines. Pour accéder aux données d’une ligne, le nom de l’élément est line. Les variables de ligne sont donc écrites avec le préfixe line.' },
      { type: 'table', headers: ['Variable à insérer', 'Donnée correspondante'], rows: [
        ['{{ line.description }}', 'Description de la prestation.'],
        ['{{ line.quantity }}', 'Quantité.'],
        ['{{ line.unit_price }}', 'Prix unitaire.'],
        ['{{ line.tax_rate }}', 'Taux de taxe.'],
        ['{{ line.subtotal }}', 'Sous-total de la ligne.'],
        ['{{ line.tax_amount }}', 'Taxe de la ligne.'],
        ['{{ line.total }}', 'Total de la ligne.']
      ] },

      { type: 'h', text: '5. Catalogue des variables : paiement' },
      { type: 'p', text: 'Pour un modèle de type Reçu de paiement, le nom racine est payment et le modèle de données est billing.Payment.' },
      { type: 'table', headers: ['Variable à insérer', 'Donnée correspondante'], rows: [
        ['{{ payment.payment_at }}', 'Date et heure du paiement.'],
        ['{{ payment.amount }}', 'Montant encaissé.'],
        ['{{ payment.reference }}', 'Référence du paiement.'],
        ['{{ payment.status }}', 'Statut du paiement.'],
        ['{{ payment.method.name }}', 'Nom de la méthode de paiement.'],
        ['{{ payment.method.provider }}', 'Fournisseur de la méthode de paiement.']
      ] },
      { type: 'h', text: 'Données du patient du paiement' },
      { type: 'table', headers: ['Variable à insérer', 'Donnée correspondante'], rows: [
        ['{{ payment.patient.first_name }}', 'Prénom.'],
        ['{{ payment.patient.middle_name }}', 'Deuxième prénom.'],
        ['{{ payment.patient.last_name }}', 'Nom.'],
        ['{{ payment.patient.birthdate }}', 'Date de naissance.'],
        ['{{ payment.patient.patient_code }}', 'Code patient.'],
        ['{{ payment.patient.phone }}', 'Téléphone.'],
        ['{{ payment.patient.address }}', 'Adresse.'],
        ['{{ payment.patient.city }}', 'Ville.']
      ] },
      { type: 'h', text: 'Facture associée au paiement' },
      { type: 'p', text: 'Le paiement expose également sa facture associée avec le préfixe payment.invoice. Les variables de facture présentées dans le tableau ci-dessous sont disponibles avec ce préfixe.' },
      { type: 'table', headers: ['Variable à insérer', 'Donnée correspondante'], rows: [
        ['{{ payment.invoice.reference_number }}', 'Référence de la facture associée.'],
        ['{{ payment.invoice.issued_at }}', 'Date d’émission.'],
        ['{{ payment.invoice.due_date }}', 'Date d’échéance.'],
        ['{{ payment.invoice.status }}', 'Statut de la facture.'],
        ['{{ payment.invoice.subtotal }}', 'Sous-total.'],
        ['{{ payment.invoice.tax_amount }}', 'Taxes.'],
        ['{{ payment.invoice.total_amount }}', 'Total.'],
        ['{{ payment.invoice.paid_amount }}', 'Montant payé.'],
        ['{{ payment.invoice.balance_due }}', 'Solde restant dû.'],
        ['{{ payment.invoice.notes }}', 'Notes de la facture.']
      ] },
      { type: 'p', text: 'Les données du patient de la facture associée sont également accessibles avec le préfixe payment.invoice.patient, suivi des mêmes champs patient : first_name, middle_name, last_name, birthdate, patient_code, phone, address et city.' },
      { type: 'p', text: 'Les lignes de la facture associée utilisent la collection payment.invoice.lines. Les variables de chaque ligne conservent le préfixe line : line.description, line.quantity, line.unit_price, line.tax_rate, line.subtotal, line.tax_amount et line.total.' },

      { type: 'h', text: '6. Catalogue des variables : inventaire' },
      { type: 'p', text: 'Pour un modèle de type Suivi de stock, le nom racine est inventory et le modèle de données est inventory.InventoryFamily.' },
      { type: 'table', headers: ['Variable à insérer', 'Donnée correspondante'], rows: [
        ['{{ inventory.name }}', 'Nom de la famille de stock.'],
        ['{{ inventory.code }}', 'Code de la famille de stock.']
      ] },
      { type: 'h', text: 'Articles de la famille : collection inventory.items' },
      { type: 'p', text: 'Une famille peut contenir plusieurs articles. La collection disponible est inventory.items et le nom de chaque élément est item. Les variables de l’article utilisent donc le préfixe item.' },
      { type: 'table', headers: ['Variable à insérer', 'Donnée correspondante'], rows: [
        ['{{ item.sku }}', 'Référence SKU de l’article.'],
        ['{{ item.name }}', 'Nom de l’article.'],
        ['{{ item.description }}', 'Description.'],
        ['{{ item.reorder_point }}', 'Seuil de réapprovisionnement.'],
        ['{{ item.reorder_quantity }}', 'Quantité de réapprovisionnement.'],
        ['{{ item.stock_quantity }}', 'Quantité actuelle en stock.'],
        ['{{ item.is_perishable }}', 'Indique si l’article est périssable.'],
        ['{{ item.is_active }}', 'Indique si l’article est actif.'],
        ['{{ item.unit.name }}', 'Nom de l’unité de mesure.'],
        ['{{ item.unit.symbol }}', 'Symbole de l’unité de mesure.']
      ] },

      { type: 'h', text: '7. Insérer plusieurs éléments dans un tableau Word' },
      { type: 'p', text: 'Les collections permettent de produire automatiquement plusieurs lignes à partir d’une liste de données. C’est notamment utile pour afficher les prestations d’une facture ou les articles d’une famille de stock.' },
      { type: 'steps', items: [
        'Créer un tableau Word avec une ligne d’en-tête et une ligne destinée aux données.',
        'Dans les cellules de cette ligne, insérer les variables de la collection correspondante.',
        'Pour les lignes de facture, utiliser par exemple {{ line.description }}, {{ line.quantity }}, {{ line.unit_price }} et {{ line.total }}.',
        'Pour les articles de stock, utiliser par exemple {{ item.name }}, {{ item.stock_quantity }} et {{ item.unit.symbol }}.',
        'Enregistrer le document DOCX et le soumettre à la validation.'
      ] },
      { type: 'p', text: 'Le moteur détecte automatiquement les variables de collection placées dans une ligne de tableau et répète cette ligne pour chaque élément de la collection. La ligne contenant les variables sert de modèle et est remplacée par les lignes générées. Il n’est pas nécessaire d’ajouter manuellement une ligne par prestation ou par article.' },
      { type: 'table', headers: ['Exemple de tableau de facture', 'Variable à placer dans la ligne de données'], rows: [
        ['Description', '{{ line.description }}'],
        ['Quantité', '{{ line.quantity }}'],
        ['Prix unitaire', '{{ line.unit_price }}'],
        ['Total', '{{ line.total }}']
      ] },
      { type: 'callout', text: 'Une même ligne de tableau ne doit pas mélanger plusieurs collections différentes. Pour une facture, utilisez les variables line.* dans la ligne répétée. Pour un inventaire, utilisez les variables item.* dans la ligne répétée.' },
      { type: 'p', text: 'Si les variables d’une collection sont placées dans un paragraphe hors tableau, leurs valeurs sont insérées à cet emplacement et séparées par des sauts de ligne. Pour une présentation structurée en colonnes, privilégiez le tableau Word.' },

      { type: 'h', text: '8. Validation du modèle DOCX' },
      { type: 'steps', items: [
        'Après l’enregistrement, revenir à la liste des modèles et ouvrir les détails du modèle concerné.',
        'Cliquer sur Valider le modèle DOCX.',
        'Consulter les variables détectées par le serveur ainsi que les éventuelles paires de marqueurs et zones signalées.',
        'Si la validation échoue, corriger le nom des variables, les accolades ou la structure du tableau dans le fichier Word.',
        'Téléverser le DOCX corrigé, enregistrer les modifications et relancer la validation.'
      ] },
      { type: 'p', text: 'Le serveur vérifie que le fichier est un DOCX lisible, que les variables utilisées sont exposées par le catalogue et que les variables de collection sont placées correctement. Il vérifie également les marqueurs de début et de fin lorsqu’ils sont utilisés.' },
      { type: 'table', headers: ['Problème détecté', 'Correction à effectuer'], rows: [
        ['Variable non exposée par le catalogue', 'Remplacer le nom par une variable réellement affichée dans le catalogue du type sélectionné.'],
        ['Variable configurée absente du DOCX', 'Vérifier le contenu du document et retirer toute déclaration inutile si une configuration personnalisée est utilisée.'],
        ['Marqueur mal formé', 'Vérifier les doubles accolades et les marqueurs de début et de fin.'],
        ['Collection utilisée hors de sa ligne répétitive', 'Placer les variables de collection dans la ligne du tableau prévue pour leur répétition.'],
        ['Fichier DOCX invalide ou illisible', 'Réouvrir le document dans Word ou LibreOffice et l’enregistrer de nouveau au format DOCX.']
      ] },

      { type: 'h', text: '9. Approbation et intégrité du modèle' },
      { type: 'steps', items: [
        'Une fois la validation réussie, revenir aux détails du modèle.',
        'Cliquer sur Approuver le modèle et confirmer l’action.',
        'Le serveur effectue une nouvelle validation avant d’accepter l’approbation.',
        'Après approbation, le modèle peut être proposé aux utilisateurs autorisés s’il est également actif.'
      ] },
      { type: 'p', text: 'L’approbation conserve l’identité de l’administrateur approbateur, la date et l’empreinte SHA-256 du fichier DOCX approuvé. Avant la génération, le serveur compare l’empreinte actuelle à celle qui a été enregistrée.' },
      { type: 'callout', text: 'Toute modification du fichier Word ou de sa configuration documentaire invalide l’approbation. Il faut alors refaire la validation et l’approbation. Un modèle non approuvé ne peut pas être utilisé pour générer un document dynamique.' },

      { type: 'h', text: '10. Activer, désactiver et modifier un modèle' },
      { type: 'p', text: 'Un modèle doit être actif et approuvé pour apparaître dans la liste des modèles proposés lors de la génération. Un modèle inactif reste consultable par l’administration, mais n’est pas proposé dans le générateur. L’administrateur peut modifier son état depuis le formulaire de modification.' },
      { type: 'p', text: 'La modification du nom ou de la description ne change pas le contenu documentaire approuvé. En revanche, le remplacement du fichier DOCX ou la modification de structure_config invalide l’approbation et impose une nouvelle validation et approbation.' },

      { type: 'h', text: '11. Générer un document à partir d’un modèle' },
      { type: 'steps', items: [
        'Ouvrir la facture, le paiement ou la famille de stock concernée dans le module correspondant.',
        'Repérer le composant de génération de document disponible sur l’écran.',
        'Choisir un modèle DOCX approuvé proposé pour ce type de document.',
        'Lancer la génération.',
        'Télécharger le fichier DOCX produit par le serveur et vérifier son contenu avant impression, transmission ou archivage.'
      ] },
      { type: 'p', text: 'Le générateur transmet au serveur l’identifiant de l’objet actuellement sélectionné. Pour une facture, il s’agit de l’identifiant de la facture ; pour un paiement, de l’identifiant du paiement ; pour un inventaire, de l’identifiant de la famille de stock. L’utilisateur ne doit pas substituer un identifiant provenant d’un autre type d’objet.' },
      { type: 'p', text: 'Le serveur vérifie le type documentaire, le rôle de l’utilisateur, l’état actif et approuvé du modèle, l’existence de l’objet demandé et l’intégrité du fichier avant de produire le DOCX.' },

      { type: 'h', text: '12. Rôles autorisés pour la génération' },
      { type: 'table', headers: ['Type de document', 'Rôles autorisés'], rows: [
        ['Facture', 'Comptable, réceptionniste, administrateur, super administrateur.'],
        ['Reçu de paiement', 'Comptable, administrateur, super administrateur.'],
        ['Suivi de stock', 'Comptable, réceptionniste, administrateur, super administrateur.'],
        ['Ordonnance', 'Non disponible dans le générateur dynamique. Workflow historique réservé au dentiste.']
      ] },
      { type: 'p', text: 'La création, la modification, la validation et l’approbation des modèles sont réservées aux administrateurs et super administrateurs. Le dentiste peut consulter les modèles actifs et approuvés, mais ne gère pas leur configuration.' },

      { type: 'h', text: '13. Cas particulier des ordonnances' },
      { type: 'p', text: 'Les ordonnances ne doivent pas être créées avec le générateur dynamique de factures, paiements et inventaire. Elles utilisent le workflow historique du dossier patient et du dentiste, avec ses propres contrôles cliniques, ses données de médicaments et son moteur DOCX.' },
      { type: 'callout', text: 'Ne choisissez pas le type ordonnance pour créer un modèle dynamique. Le catalogue ordonnance est informatif et ne rend pas ce type disponible dans le générateur dynamique.' },

      { type: 'h', text: '14. Créer un modèle Word d’ordonnance destiné aux médecins' },
      { type: 'p', text: 'Dental Clinic permet à l’administrateur de préparer un ou plusieurs modèles Word d’ordonnance. Le médecin ne crée pas la mise en page : il sélectionne un modèle déjà validé et approuvé depuis le dossier du patient. Le fichier DOCX définit l’apparence de l’ordonnance, tandis que le serveur insère les informations du patient, du dentiste, la date et les données des médicaments.' },

      { type: 'h', text: 'Comprendre le circuit technique' },
      { type: 'p', text: 'Un modèle d’ordonnance utilise le modèle DocumentTemplate du module Documents, mais reste distinct des modèles dynamiques de facture, de paiement et d’inventaire. Dans le formulaire de création, il faut conserver le type « Aucun type dynamique (modèle historique) ». Ne sélectionnez aucun type dynamique et ne renseignez pas de configuration de facture, de paiement ou de stock.' },
      { type: 'callout', text: 'Le modèle d’ordonnance n’est pas créé dans un formulaire médical séparé. Il est créé par l’administrateur dans Documents, puis proposé au dentiste après approbation.' },

      { type: 'h', text: 'Préparer le fichier Word' },
      { type: 'steps', items: [
        'Ouvrir Microsoft Word ou LibreOffice et créer un document vierge au format DOCX.',
        'Construire la mise en page de l’ordonnance : en-tête de la clinique, coordonnées, titre, informations du patient, date, zone de prescription, notes éventuelles et espace de signature du médecin.',
        'Placer les variables exactement aux endroits où les données doivent apparaître. Respecter les noms et les doubles accolades indiqués dans le catalogue ci-dessous.',
        'Prévoir suffisamment d’espace pour les médicaments : le nombre de lignes dépend du nombre de médicaments saisis par le dentiste.',
        'Enregistrer le document au format DOCX.'
      ] },
      { type: 'p', text: 'Le moteur remplace les variables au moment de la génération. Les variables doivent être écrites intégralement dans le document Word ; ne coupez pas une variable entre plusieurs paragraphes ou éléments de mise en page.' },

      { type: 'h', text: 'Variables du patient' },
      { type: 'table', headers: ['Variable DOCX', 'Valeur insérée'], rows: [
        ['{{ patient_name }}', 'Nom complet du patient.'],
        ['{{ patient.first_name }}', 'Prénom.'],
        ['{{ patient.middle_name }}', 'Deuxième prénom.'],
        ['{{ patient.last_name }}', 'Nom.'],
        ['{{ patient.patient_code }}', 'Code patient.'],
        ['{{ patient.birthdate }}', 'Date de naissance.'],
        ['{{ patient.phone }}', 'Téléphone.'],
        ['{{ patient.address }}', 'Adresse.'],
        ['{{ patient.city }}', 'Ville.']
      ] },

      { type: 'h', text: 'Variables du dentiste et de l’ordonnance' },
      { type: 'table', headers: ['Variable DOCX', 'Valeur insérée'], rows: [
        ['{{ dentist.first_name }}', 'Prénom du dentiste connecté.'],
        ['{{ dentist.last_name }}', 'Nom du dentiste connecté.'],
        ['{{ dentist.email }}', 'Adresse e-mail du dentiste.'],
        ['{{ dentist.phone }}', 'Téléphone du dentiste.'],
        ['{{ document_date }}', 'Date de génération du document.'],
        ['{{ prescription.date }}', 'Date de génération de l’ordonnance.'],
        ['{{ prescription.notes }}', 'Notes saisies lors de la création de l’ordonnance.']
      ] },

      { type: 'h', text: 'Insérer les médicaments : méthode simple' },
      { type: 'p', text: 'Pour obtenir une liste complète sans construire de tableau, insérer la variable {{ prescription_details }} dans un paragraphe Word. Le serveur génère un bloc par médicament avec son nom, son dosage, sa fréquence, sa voie, ses dates de début et de fin, sa durée lorsque les deux dates sont renseignées et ses notes. Les blocs sont séparés par une ligne vide.' },
      { type: 'p', text: 'Cette méthode ne nécessite pas les marqueurs prescription_start et prescription_end. Elle convient lorsque la présentation sous forme de liste textuelle correspond à la mise en page souhaitée.' },

      { type: 'h', text: 'Insérer les médicaments dans un tableau Word' },
      { type: 'p', text: 'Pour une présentation structurée en colonnes, créer un tableau Word et placer les variables medication.* dans une seule ligne destinée aux données. Le serveur duplique automatiquement cette ligne pour chaque médicament transmis.' },
      { type: 'table', headers: ['Variable DOCX', 'Valeur insérée'], rows: [
        ['{{ medication.name }}', 'Nom du médicament.'],
        ['{{ medication.dosage }}', 'Dosage.'],
        ['{{ medication.frequency }}', 'Fréquence de prise.'],
        ['{{ medication.route }}', 'Voie d’administration.'],
        ['{{ medication.start_date }}', 'Date de début.'],
        ['{{ medication.end_date }}', 'Date de fin, si renseignée.'],
        ['{{ medication.notes }}', 'Notes associées au médicament.']
      ] },
      { type: 'steps', items: [
        'Créer le tableau avec une ligne d’en-tête et une ligne de données.',
        'Insérer les variables medication.* dans les cellules de la ligne de données.',
        'Placer le marqueur {{ prescription_start }} dans un paragraphe avant la zone du tableau.',
        'Placer le marqueur {{ prescription_end }} dans un paragraphe après la zone du tableau.',
        'Vérifier que les deux marqueurs sont présents une seule fois, dans cet ordre et dans la même partie du document.',
        'Enregistrer le DOCX.'
      ] },
      { type: 'callout', text: 'Les variables medication.* doivent obligatoirement se trouver dans une ligne de tableau. Si elles sont placées dans un paragraphe ordinaire, le serveur refuse le modèle. Les marqueurs prescription_start et prescription_end doivent encadrer logiquement la zone de prescription.' },

      { type: 'h', text: 'Créer le modèle dans Dental Clinic' },
      { type: 'steps', items: [
        'Se connecter avec un compte administrateur ou super administrateur.',
        'Ouvrir Documents puis cliquer sur Créer un modèle.',
        'Saisir un nom explicite, par exemple « Ordonnance standard », et une description permettant d’identifier son usage.',
        'Dans Structure documentaire, choisir « Aucun type dynamique (modèle historique) ». Ne sélectionner ni Facture, ni Reçu de paiement, ni Suivi de stock.',
        'Téléverser le fichier DOCX préparé précédemment.',
        'Laisser le modèle actif pour qu’il puisse être proposé aux médecins.',
        'Cliquer sur Enregistrer.'
      ] },
      { type: 'p', text: 'Pour ce circuit, le fichier DOCX est indispensable à la validation et à l’approbation. Le serveur inspecte les variables spécifiques à l’ordonnance ; il ne les valide pas à partir du catalogue générique des factures, paiements et inventaires.' },

      { type: 'h', text: 'Valider et approuver le modèle d’ordonnance' },
      { type: 'steps', items: [
        'Revenir à la liste des modèles et ouvrir les détails du modèle d’ordonnance.',
        'Cliquer sur Valider le modèle DOCX.',
        'Examiner les variables détectées par le serveur et corriger le fichier Word si une erreur est signalée.',
        'Après une validation réussie, cliquer sur Approuver et confirmer.',
        'Vérifier que le modèle apparaît comme actif et approuvé.'
      ] },
      { type: 'p', text: 'Le serveur vérifie que le fichier est un DOCX lisible, que toutes les variables appartiennent à la liste autorisée et que les marqueurs de prescription sont correctement formés. L’approbation enregistre l’administrateur, la date et l’empreinte SHA-256 du fichier.' },
      { type: 'callout', text: 'Après toute modification du fichier DOCX, l’approbation est invalidée. Il faut téléverser le nouveau fichier, relancer la validation puis approuver de nouveau le modèle.' },

      { type: 'h', text: 'Comment le médecin utilise le modèle' },
      { type: 'steps', items: [
        'Ouvrir le dossier du patient et accéder à la section Ordonnances.',
        'Sélectionner le modèle d’ordonnance actif et approuvé.',
        'Sélectionner le rendez-vous confirmé correspondant à la séance.',
        'Ajouter les médicaments en renseignant leur nom, dosage, fréquence, voie et dates de traitement. Les notes sont facultatives.',
        'Vérifier les médicaments déjà enregistrés dans le dossier et les corriger si nécessaire.',
        'Ajouter les notes générales de l’ordonnance si besoin.',
        'Cliquer sur Générer l’ordonnance.',
        'Ouvrir le fichier DOCX réellement généré par le serveur et vérifier les informations avant impression ou remise au patient.'
      ] },
      { type: 'p', text: 'Les médicaments sont enregistrés dans le dossier du patient avant la génération. Les lignes déjà enregistrées peuvent être réutilisées ou mises à jour ; les nouvelles lignes sont créées avec le dentiste connecté comme prescripteur.' },
      { type: 'p', text: 'Le backend vérifie que le rendez-vous appartient au dentiste connecté, concerne le patient sélectionné, possède le statut confirmed et que l’heure courante se trouve dans le créneau du rendez-vous. Il vérifie également que chaque médicament appartient au patient et a été prescrit par ce dentiste.' },
      { type: 'p', text: 'Le modèle doit toujours être actif et approuvé. Le serveur contrôle de nouveau l’empreinte SHA-256 du fichier source avant de générer l’ordonnance. Le résultat est conservé dans le dossier sous la forme d’un véritable fichier DOCX, et non d’un aperçu HTML.' },

      { type: 'callout', text: 'Le médecin ne crée, ne modifie et n’approuve pas les modèles Word. Il utilise uniquement les modèles actifs et approuvés mis à sa disposition par l’administration.' }
    ],
  },  {
    id: 'inventaire',
    title: '10. Gérer l’inventaire',
    blocks: [
      { type: 'h', text: 'Référentiels et articles' },
      { type: 'p', text: 'Le stock s’appuie sur les catégories MAT (matériel) et CON (consommable), familles, unités, fournisseurs et articles. Les catégories, familles, fournisseurs et unités sont administrés par les rôles administrateur et super administrateur. Les opérations de stock sont autorisées aux rôles administrateur, super administrateur, comptable et réceptionniste.' },
      { type: 'p', text: 'Chaque article doit appartenir à une famille active. Le SKU est généré par le serveur sous la forme DCL-<catégorie>-<famille>-<numéro>. Le SKU et la famille d’un article existant sont immuables. Un stock négatif est interdit.' },
      { type: 'h', text: 'Entrée et sortie' },
      { type: 'p', text: 'Une entrée enregistre l’article, la quantité, le coût unitaire et, si disponible, le fournisseur ainsi que les informations de lot et de péremption. Le serveur associe l’utilisateur qui réceptionne et met à jour le stock.' },
      { type: 'p', text: 'Une sortie enregistre la quantité utilisée. Les allocations aux lots conservent la traçabilité et empêchent une sortie supérieure à la quantité disponible.' },
      { type: 'h', text: 'Alertes et destructions' },
      { type: 'p', text: 'Les alertes couvrent notamment les seuils de réapprovisionnement et les dates de péremption. Le délai d’alerte avant péremption est paramétrable par article.' },
      { type: 'p', text: 'Une destruction se prépare comme un document avec ses lignes. Sa création ne déduit pas encore les quantités. Il faut exécuter l’action Appliquer : le système contrôle les lots et quantités, déduit les quantités des lots et du stock physique, passe le document à completed et synchronise les alertes.' },
      { type: 'callout', text: 'Ne pas confondre enregistrer une destruction et l’appliquer. La diminution effective du stock intervient uniquement lors de l’action dédiée.' },
    ],
  },
  {
    id: 'autres-modules',
    title: '11. Autres modules disponibles dans le backend',
    blocks: [
      { type: 'h', text: 'Plans de traitement' },
      { type: 'p', text: 'Le backend contient les plans de traitement, étapes, éléments, approbations, coûts estimés et versions. Les statuts du plan sont draft, active et approved. Le modèle conserve notamment les données d’approbation patient, les étapes séquencées, les coûts et les dates prévues. L’interface React examinée ne présente pas encore de parcours complet dédié.' },
      { type: 'h', text: 'Odontogramme' },
      { type: 'p', text: 'Le backend gère un odontogramme versionné par patient, les dents, leurs états, les états de surface, remarques, diagnostics, historiques et traitements associés. Aucun écran React complet n’a été identifié dans le tableau de bord examiné.' },
      { type: 'h', text: 'Imagerie, personnel, rapports et notifications' },
      { type: 'p', text: 'Les ressources d’imagerie médicale, de personnel, de rapports, de notifications et de modèles de notification sont exposées par l’API avec leurs permissions. Tous ces domaines ne disposent pas encore d’un parcours utilisateur complet intégré dans le tableau de bord.' },
    ],
  },
  {
    id: 'permissions',
    title: '12. Matrice rapide des permissions',
    blocks: [
      { type: 'table', headers: ['Opération', 'Rôles principalement autorisés'], rows: [
        ['Créer / modifier les patients administratifs', 'Réceptionniste, administrateur, super administrateur.'],
        ['Dossier clinique, allergies, antécédents et médicaments', 'Dentiste, pour les patients qui lui sont rattachés.'],
        ['Gérer les rendez-vous', 'Dentiste, réceptionniste, administrateur, super administrateur ; confirmation dédiée réservée à la réception.'],
        ['Créer un traitement ou générer une ordonnance', 'Dentiste.'],
        ['Consulter les factures', 'Comptable, réceptionniste, administrateur, super administrateur.'],
        ['Modifier échéance et notes d’une facture', 'Administrateur via l’API PATCH.'],
        ['Créer / modifier les lignes de facture', 'Dentiste via la permission API ; suppression refusée.'],
        ['Créer / supprimer un paiement', 'Comptable, administrateur, super administrateur.'],
        ['Gérer les méthodes de paiement et les avoirs', 'Comptable, administrateur, super administrateur.'],
        ['Gérer les catégories et tarifs de prestations', 'Administrateur, super administrateur.'],
        ['Gérer les référentiels de stock', 'Administrateur, super administrateur.'],
        ['Mouvements de stock', 'Administrateur, super administrateur, comptable, réceptionniste.'],
        ['Modèles de documents', 'Administrateur / super administrateur ; consultation limitée pour le dentiste.'],
        ['Journal d’audit', 'Super administrateur.'],
      ] },
      { type: 'p', text: 'Cette matrice résume les permissions vérifiées dans le code. Certaines vues ajoutent des restrictions par patient, rendez-vous, utilisateur ou action. La réponse du backend reste l’autorité finale.' },
    ],
  },
  {
    id: 'depannage',
    title: '13. Comprendre les erreurs courantes',
    blocks: [
      { type: 'table', headers: ['Message ou situation', 'Cause probable et action'], rows: [
        ['Aucun rendez-vous confirmé', 'Le patient n’a pas de séance confirmed disponible. Faire confirmer le rendez-vous et vérifier le créneau.'],
        ['Le rendez-vous n’appartient pas au dentiste connecté', 'Le rendez-vous est affecté à un autre praticien. Sélectionner la séance correcte.'],
        ['L’heure actuelle doit appartenir au créneau', 'La séance n’a pas commencé ou sa fin est atteinte. Les actes et ordonnances sont limités au créneau.'],
        ['Aucun modèle approuvé disponible', 'Un administrateur doit téléverser, valider et approuver un modèle DOCX actif.'],
        ['Aucun tarif applicable', 'Configurer un tarif dont la date d’effet est antérieure ou égale à la date du traitement.'],
        ['Facturation bloquée pour plusieurs factures sur une séance', 'Les traitements du rendez-vous sont déjà répartis sur plusieurs factures. Ne pas forcer le rattachement ; faire examiner l’historique.'],
        ['Paiement supérieur au solde', 'Réduire le montant ou sélectionner une facture ayant un solde suffisant.'],
        ['Patient du paiement différent du patient de la facture', 'Sélectionner la facture correspondant au patient.'],
        ['Destruction enregistrée mais stock inchangé', 'Le document de destruction n’a pas encore été appliqué.'],
      ] },
      { type: 'callout', text: 'En cas d’erreur, ne répétez pas aveuglément une opération clinique ou financière. Vérifiez d’abord si l’objet a été créé, puis contrôlez les références et l’historique.' },
    ],
  },
  {
    id: 'bonnes-pratiques',
    title: '14. Bonnes pratiques',
    blocks: [
      { type: 'steps', items: [
        'Vérifier l’identité du patient avant tout acte, ordonnance, facture ou paiement.',
        'Confirmer le rendez-vous et vérifier le dentiste, la date et le créneau avant la consultation.',
        'Renseigner les prestations et tarifs avec des dates d’effet cohérentes avant la première facturation.',
        'Ne pas modifier un tarif historique pour corriger une facture déjà émise ; examiner la procédure d’avoir ou de correction comptable.',
        'Enregistrer chaque paiement sur la bonne facture et conserver la référence de transaction lorsqu’elle existe.',
        'Vérifier le solde après chaque encaissement ou suppression de paiement.',
        'Ne pas modifier un modèle Word après approbation sans le revalider et le réapprouver.',
        'Pour une destruction de stock, contrôler les lots puis appliquer explicitement le document.',
        'Ne jamais partager les identifiants de connexion.',
      ] },
    ],
  },
  {
    id: 'perimetre',
    title: '15. Périmètre et mise à jour du guide',
    blocks: [
      { type: 'p', text: 'Ce guide décrit le dépôt GitHub CHAFAI802/dental_clinic, branche main, examiné le 20 novembre 2026. Il ne constitue pas une inspection en direct de la production, de sa base de données ou des comptes réels. Les catalogues, tarifs, méthodes de paiement, horaires, modèles approuvés et comptes actifs dépendent des paramètres de chaque installation.' },
      { type: 'p', text: 'Certaines fonctions sont présentes dans l’API mais leur écran utilisateur complet n’est pas encore intégré. Elles sont signalées dans les sections correspondantes afin de ne pas présenter une fonction backend comme une procédure disponible à tous les employés.' },
      { type: 'p', text: 'La documentation doit être revue lorsque les écrans, permissions ou règles métier évoluent. Avant diffusion officielle au personnel, effectuer une recette sur l’environnement de test avec les rôles et paramètres réellement utilisés par la clinique.' },
    ],
  },
]

function GuideBlock({ block }) {
  if (block.type === 'p') return <p>{block.text}</p>
  if (block.type === 'h') return <h3>{block.text}</h3>
  if (block.type === 'callout') return <div className="documentation-callout">{block.text}</div>

  if (block.type === 'steps') {
    return (
      <ol className="documentation-list">
        {block.items.map((item) => <li key={item}>{item}</li>)}
      </ol>
    )
  }

  if (block.type === 'table') {
    return (
      <div className="table-shell documentation-table-shell">
        <table className="documentation-table">
          <thead>
            <tr>{block.headers.map((header) => <th key={header}>{header}</th>)}</tr>
          </thead>
          <tbody>
            {block.rows.map((row) => (
              <tr key={row[0]}>
                {row.map((cell, index) => <td key={`${row[0]}-${index}`}>{cell}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return null
}


function AdminGuideBlock({ block }) {
  if (block.type === 'paragraph') {
    return <p>{block.text}</p>
  }

  if (block.type === 'note') {
    return (
      <div className="documentation-callout">
        {block.text}
      </div>
    )
  }

  if (block.type === 'list') {
    return (
      <ul className="documentation-list">
        {block.items.map((item, index) => (
          <li key={`${index}-${item}`}>{item}</li>
        ))}
      </ul>
    )
  }

  return null
}

function DocumentationPage() {
  const { user } = useAuth()

  const canViewAdminGuide = [
    'super_admin',
    'administrator',
  ].includes(user?.role)

  const [adminGuide, setAdminGuide] = useState(null)
  const [adminGuideLoading, setAdminGuideLoading] = useState(false)
  const [adminGuideError, setAdminGuideError] = useState('')

  const [isDownloading, setIsDownloading] = useState('')
  const [downloadError, setDownloadError] = useState('')


  useEffect(() => {
    if (!canViewAdminGuide) {
      setAdminGuide(null)
      setAdminGuideError('')
      setAdminGuideLoading(false)
      return
    }

    let cancelled = false

    const loadAdminGuide = async () => {
      setAdminGuideLoading(true)
      setAdminGuideError('')

      try {
        const data = await apiGet('/admin-guide/')

        if (!cancelled) {
          setAdminGuide(data)
        }
      } catch (error) {
        if (!cancelled) {
          setAdminGuideError(
            error?.message || 'Impossible de charger le guide administrateur.',
          )
        }
      } finally {
        if (!cancelled) {
          setAdminGuideLoading(false)
        }
      }
    }

    loadAdminGuide()

    return () => {
      cancelled = true
    }
  }, [canViewAdminGuide])

  const downloadDocument = async (format) => {
    const fileConfig = DOCUMENTS[format]
    if (!fileConfig) return

    setIsDownloading(format)
    setDownloadError('')

    try {
      const { blob, filename } = await apiDownload(fileConfig.endpoint)
      const objectUrl = URL.createObjectURL(blob)
      const link = window.document.createElement('a')
      link.href = objectUrl
      link.download = filename || fileConfig.filename
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
    } catch (error) {
      setDownloadError(error?.message || `Impossible de télécharger le document ${fileConfig.label}.`)
    } finally {
      setIsDownloading('')
    }
  }

  return (
    <section className="documentation-page">
      <div className="dashboard-page-header documentation-header">
        <div>
          <h2>Guide utilisateur Dental Clinic</h2>
          <p>
            Retrouvez les procédures et les règles métier de l’application.
            Le contenu est consultable directement dans le navigateur.
          </p>
        </div>
        <div className="documentation-actions">
          <button
            type="button"
            className="btn"
            onClick={() => downloadDocument('pdf')}
            disabled={Boolean(isDownloading)}
          >
            {isDownloading === 'pdf' ? 'Préparation…' : 'Télécharger le PDF'}
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => downloadDocument('docx')}
            disabled={Boolean(isDownloading)}
          >
            {isDownloading === 'docx' ? 'Préparation…' : 'Télécharger le Word'}
          </button>
        </div>
      </div>

      {downloadError && <p className="error-text" role="alert">{downloadError}</p>}

      <div className="documentation-layout">
        <aside className="documentation-toc" aria-label="Sommaire du guide">
          <h3>Sommaire</h3>
          <nav>
            {GUIDE_SECTIONS.map((section) => (
              <a key={section.id} href={`#${section.id}`}>{section.title}</a>
            ))}
          </nav>
        </aside>

        <article className="documentation-article">
          <div className="documentation-intro">
            <p className="documentation-eyebrow">MANUEL UTILISATEUR · VERSION 1.0</p>
            <h1>Utiliser Dental Clinic</h1>
            <p>
              Ce guide s’adresse aux membres de l’équipe de la clinique. Il décrit
              les parcours disponibles et précise les contrôles automatiques qui
              protègent les dossiers et les opérations financières.
            </p>
            <p className="documentation-meta">Référence du code : CHAFAI802/dental_clinic · 20 novembre 2026</p>
          </div>

          {GUIDE_SECTIONS.map((section) => (
            <section className="documentation-section" id={section.id} key={section.id}>
              <h2>{section.title}</h2>
              {section.blocks.map((block, index) => (
                <GuideBlock block={block} key={`${section.id}-${index}`} />
              ))}
            </section>
          ))}

          <div className="documentation-endnote">
            <strong>Fin du guide.</strong> Pour une opération refusée ou un résultat inattendu,
            relever le message affiché et contacter le responsable de la clinique ou le support.
          </div>
        </article>
      </div>

      {canViewAdminGuide && (
        <div className="documentation-admin">
          {adminGuideLoading && (
            <p role="status">Chargement du guide administrateur…</p>
          )}

          {adminGuideError && (
            <p className="error-text" role="alert">
              {adminGuideError}
            </p>
          )}

          {adminGuide && (
            <>
              <div className="dashboard-page-header">
                <div>
                  <h2>Guide administrateur</h2>
                  <p>
                    Documentation réservée aux administrateurs et
                    super administrateurs.
                  </p>
                </div>
              </div>

              <div className="documentation-layout">
                <aside
                  className="documentation-toc"
                  aria-label="Sommaire du guide administrateur"
                >
                  <h3>Sommaire administrateur</h3>

                  <nav>
                    {adminGuide.sections.map((section) => (
                      <a
                        key={section.id}
                        href={`#admin-${section.id}`}
                      >
                        {section.title}
                      </a>
                    ))}
                  </nav>
                </aside>

                <article className="documentation-article">
                  <div className="documentation-intro">
                    <p className="documentation-eyebrow">
                      MANUEL ADMINISTRATEUR · VERSION {adminGuide.version}
                    </p>

                    <h1>{adminGuide.title}</h1>

                    <p>
                      Ce guide décrit les responsabilités administratives,
                      les paramètres métier et les contrôles à effectuer
                      dans Dental Clinic.
                    </p>
                  </div>

                  {adminGuide.sections.map((section) => (
                    <section
                      className="documentation-section"
                      id={`admin-${section.id}`}
                      key={section.id}
                    >
                      <h2>{section.title}</h2>

                      {section.blocks.map((block, index) => (
                        <AdminGuideBlock
                          block={block}
                          key={`${section.id}-${index}`}
                        />
                      ))}
                    </section>
                  ))}

                  <div className="documentation-endnote">
                    <strong>Fin du guide administrateur.</strong>
                    Les droits effectifs restent déterminés par les
                    permissions vérifiées côté serveur.
                  </div>
                </article>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  )
}

export default DocumentationPage
