# Tableau de Bord Météo Dynamique

Projet réalisé dans le cadre du cours LOG3500.

## Technologies utilisées

- HTML5
- CSS3
- JavaScript
- API Open-Meteo

## Fonctionnalités

- Recherche d'une ville
- Température actuelle
- Vitesse du vent
- Description météo
- Gestion des erreurs
- Responsive Design
- Accessibilité (ARIA)

## API utilisées

Géocodage :
https://geocoding-api.open-meteo.com

Prévisions météo :
https://api.open-meteo.com

• Architecture découplée Frontend / Backend : Le navigateur communique uniquement avec ton API REST sécurisée (/api/meteo et /api/conseil-ia), garantissant l'isolation complète des secrets.
• Outil MCP standardisé : Le fichier backend/mcp-server.js expose l'outil analyser_meteo_ville (validé avec Zod sur transport stdio), permettant à n'importe quel agent autonome de consommer tes prévisions structurées.
• Valeur métier monétisable : Transformation de données brutes gratuites en recommandations opérationnelles ciblées (agriculture, navigation, logistique et événements).
