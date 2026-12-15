import React from 'react';
// Icônes des formulaires d'authentification (chargées ici et non dans le layout racine
// pour garder la page d'accueil légère).
import '@fortawesome/fontawesome-free/css/fontawesome.min.css';
import '@fortawesome/fontawesome-free/css/solid.min.css';
import '@fortawesome/fontawesome-free/css/regular.min.css';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
