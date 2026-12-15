// components/Footer.tsx
"use client";
import React from 'react';
import Image from 'next/image';
import { useTranslation } from './I18nProvider';

const colClass = 'min-w-[250px] flex-1 max-[992px]:w-full max-[992px]:max-w-[400px]';
const titleClass = 'mb-5 text-[1.4em] font-bold text-snow';
const linkClass = 'link-underline text-silver transition-colors duration-300 hover:text-brand';
const socialImgClass = 'mr-[15px] size-[30px] rounded-md grayscale brightness-150 transition-[filter] duration-300 hover:grayscale-0 hover:brightness-100';

export default function Footer() {
    const { t } = useTranslation();

    return (
        <footer id="contact" className="bg-night pb-5 pt-[60px] text-[0.95em] text-silver">
            <div className="mx-auto max-w-[1200px] px-5">
                <div className="mb-10 flex flex-wrap justify-between gap-[30px] max-[992px]:flex-col max-[992px]:items-center max-[992px]:text-center">
                    <div className={colClass}>
                        <Image
                            src="/images/logo.jpg"
                            alt="Yowyob Feedback Logo"
                            width={40}
                            height={40}
                            className="mb-5 inline-block h-10 w-auto"
                        />
                        <p className="mb-2.5">{t('footer.tagline')}</p>
                    </div>
                    <div className={colClass}>
                        <h3 className={titleClass}>{t('footer.quickLinks')}</h3>
                        <ul className="list-none">
                            <li className="mb-2.5"><a href="#features" className={linkClass}>{t('header.features')}</a></li>
                            <li className="mb-2.5"><a href="#how-it-works" className={linkClass}>{t('header.howItWorks')}</a></li>
                            <li className="mb-2.5"><a href="#testimonials" className={linkClass}>{t('header.testimonials')}</a></li>
                            <li className="mb-2.5"><a href="#" className={linkClass}>Conditions Générales</a></li>
                        </ul>
                    </div>
                    <div className={colClass}>
                        <h3 className={titleClass}>{t('footer.contactTitle')}</h3>
                        <p className="mb-2.5">{t('footer.email')}</p>
                        <p className="mb-2.5">{t('footer.phone')}</p>
                        <div className="mt-5 flex max-[992px]:justify-center">
                            <a href="#" aria-label="Facebook" title="Facebook">
                                <Image src="/images/facebook.jpeg" alt="Facebook" width={36} height={36} className={socialImgClass} />
                            </a>
                            <a href="#" aria-label="X (anciennement Twitter)" title="X">
                                <Image src="/images/X.png" alt="X" width={36} height={36} className={socialImgClass} />
                            </a>
                            <a href="#" aria-label="LinkedIn" title="LinkedIn">
                                <Image src="/images/linkedin.png" alt="LinkedIn" width={36} height={36} className={socialImgClass} />
                            </a>
                        </div>
                    </div>
                </div>
                <div className="border-t border-solid border-steel pt-5 text-center text-silver">
                    <p>{t('footer.rights')}</p>
                </div>
            </div>
        </footer>
    );
}
