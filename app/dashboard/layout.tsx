import React from 'react';
// Font Awesome n'est utilisé que dans le tableau de bord : on ne charge que les styles
// « solid » et « regular » (pas les icônes de marque ni la compatibilité v4).
import '@fortawesome/fontawesome-free/css/fontawesome.min.css';
import '@fortawesome/fontawesome-free/css/solid.min.css';
import '@fortawesome/fontawesome-free/css/regular.min.css';
import DashboardClient from './DashboardClient';

export const metadata = {
    title: 'Dashboard - Yowyob Feedback',
    description: 'Gérez vos feedbacks, projets et votre compte.',
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return (
        <DashboardClient>
            {children}
        </DashboardClient>
    );
}
