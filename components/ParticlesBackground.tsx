'use client';

import React, { useEffect, useState } from 'react';
import Particles, { initParticlesEngine } from '@tsparticles/react';
import type { ISourceOptions } from '@tsparticles/engine';

// Configuration des particules (adaptée au thème)
const particlesConfig: ISourceOptions = {
    fpsLimit: 60,
    fullScreen: { enable: true, zIndex: 0 }, // canvas fixe de la taille de l'écran (pas de toute la page)
    interactivity: {
        events: { onHover: { enable: true, mode: "repulse" }, resize: { enable: true } },
        modes: { repulse: { distance: 100, duration: 0.4 } },
    },
    particles: {
        color: { value: "#8E24AA" },
        links: { color: "#6A1B9A", distance: 150, enable: true, opacity: 0.5, width: 1 },
        move: { enable: true, outModes: { default: "bounce" }, speed: 1 },
        number: { density: { enable: true }, value: 80 },
        opacity: { value: 0.5 },
        shape: { type: "circle" },
        size: { value: { min: 1, max: 5 } },
    },
    detectRetina: true,
};

/** Fond de particules animées. Chargé à la demande par MagicPageEnhancer. */
export default function ParticlesBackground() {
    const [ready, setReady] = useState(false);

    useEffect(() => {
        initParticlesEngine(async () => {
            // Moteur par défaut, aucun préréglage supplémentaire
        }).then(() => setReady(true));
    }, []);

    return ready ? <Particles id="tsparticles" options={particlesConfig} /> : null;
}
