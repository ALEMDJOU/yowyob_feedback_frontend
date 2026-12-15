"use client"
import React, { useState, ChangeEvent } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { authService } from '@/lib/services';
import { UserType, RegisterRequestDTO } from '@/lib/types/api';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ToastProvider';
import { useTranslation } from '@/components/I18nProvider';
import { AuthShell, Field, PasswordInput, SubmitButton, TextArea, TextInput } from '@/components/auth/AuthShell';
import { cn } from '@/lib/ui';

export default function SignupPage() {
    const router = useRouter();
    const { t } = useTranslation();
    const [userType, setUserType] = useState<UserType>(UserType.PERSON);
    const [uploading, setUploading] = useState(false);
    const [confirmPassword, setConfirmPassword] = useState('');

    const [formData, setFormData] = useState<Partial<RegisterRequestDTO>>({
        // ... same
        user_type: UserType.PERSON,
        email: '',
        password: '',
        contact: '',
        user_firstname: '',
        user_lastname: '',
        occupation: '',
        organization_name: '',
        user_logo: '',
        location: '',
        description: '',
        domain: ''
    });

    const { showToast } = useToast();
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState(1);

    // Validation Regex
    const cameroonPhoneRegex = /^(2|6)[0-9]{8}$/;
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

    // Helper pour la validation visuelle du mot de passe
    const passwordMetadata = {
        hasMinLength: (formData.password?.length || 0) >= 8,
        hasUpper: /[A-Z]/.test(formData.password || ''),
        hasLower: /[a-z]/.test(formData.password || ''),
        hasNumber: /\d/.test(formData.password || ''),
        hasSpecial: /[@$!%*?&]/.test(formData.password || '')
    };

    const itemVariants = {
        hidden: { opacity: 0, x: 20 },
        visible: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -20 }
    };

    const handleInputChange = (field: keyof RegisterRequestDTO, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const validateStep1 = () => {
        if (userType === UserType.PERSON) {
            if (!formData.user_firstname || !formData.user_lastname) {
                showToast(t('auth.signup.errName'), "error");
                return false;
            }
        } else {
            if (!formData.organization_name) {
                showToast(t('auth.signup.errOrgName'), "error");
                return false;
            }
        }

        if (!formData.domain || !formData.contact || !formData.email) {
            showToast(t('auth.signup.errContact'), "error");
            return false;
        }

        if (!cameroonPhoneRegex.test(formData.contact || '')) {
            showToast(t('auth.signup.errPhone'), "error");
            return false;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email || '')) {
            showToast(t('auth.signup.errEmail'), "error");
            return false;
        }

        return true;
    };

    const nextStep = () => {
        if (validateStep1()) {
            setStep(2);
            window.scrollTo(0, 0);
        }
    };

    const prevStep = () => {
        setStep(1);
        window.scrollTo(0, 0);
    };

    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault();

        if (step === 1) {
            nextStep();
            return;
        }

        // Validations locales Step 2
        if (userType === UserType.PERSON && !formData.occupation) {
            showToast(t('auth.signup.errOccupation'), "error");
            return;
        }

        if (!formData.location || !formData.description) {
            showToast(t('auth.signup.errLocation'), "error");
            return;
        }

        if (!passwordRegex.test(formData.password || '')) {
            showToast(t('auth.signup.errPasswordRules'), "error");
            return;
        }

        if (formData.password !== confirmPassword) {
            showToast(t('auth.errors.passwordMismatch'), "error");
            return;
        }

        setLoading(true);
        try {
            // MAPPING STRICT POUR LA BASE DE DONNÉES
            const finalData = { ...formData };
            if (userType === UserType.ORGANIZATION) {
                // On mappe obligatoirement organization_name vers user_lastname pour la BD
                finalData.user_lastname = formData.organization_name;
                finalData.user_firstname = '';
                finalData.occupation = '';
            } else if (userType === UserType.PERSON && formData.location) {
                // WORKAROUND: The backend Person entity lacks a 'location' field.
                // We append it to the description to persist it without backend changes.
                finalData.description = `${formData.description} [Location: ${formData.location}]`;
            }

            await authService.register(finalData as RegisterRequestDTO);
            showToast(t('auth.signup.success'), "success");
            router.push('/dashboard/feed');
        } catch (err: any) {
            showToast(err.message || t('auth.signup.failed'), "error");
        } finally {
            setLoading(false);
        }
    };

    const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
        try {
            setUploading(true);
            if (!e.target.files || e.target.files.length === 0) return;
            const file = e.target.files[0];
            const filePath = `profiles/${Date.now()}-${file.name}`;
            const { supabase } = await import('@/lib/supabase'); // chargé à la demande
            const { error: uploadError } = await supabase.storage.from('yowyob_feedback').upload(filePath, file);
            if (uploadError) throw uploadError;
            const { data } = supabase.storage.from('yowyob_feedback').getPublicUrl(filePath);
            handleInputChange('user_logo', data.publicUrl);
            showToast(t('auth.signup.uploadOk'), "success");
        } catch (err: any) {
            showToast(t('auth.signup.uploadFailed') + ' ' + err.message, "error");
        } finally {
            setUploading(false);
        }
    };

    const checks = [
        { met: passwordMetadata.hasMinLength, text: t('auth.signup.ruleLength') },
        { met: passwordMetadata.hasUpper, text: t('auth.signup.ruleUpper') },
        { met: passwordMetadata.hasLower, text: t('auth.signup.ruleLower') },
        { met: passwordMetadata.hasNumber, text: t('auth.signup.ruleNumber') },
        { met: passwordMetadata.hasSpecial, text: t('auth.signup.ruleSpecial') },
    ];
    const score = checks.filter((c) => c.met).length;
    const strength = score <= 2 ? { label: t('auth.signup.weak'), color: 'bg-red-500', text: 'text-red-600' }
        : score <= 4 ? { label: t('auth.signup.medium'), color: 'bg-amber-500', text: 'text-amber-600' }
            : { label: t('auth.signup.strong'), color: 'bg-emerald-500', text: 'text-emerald-600' };

    const isPerson = userType === UserType.PERSON;
    const steps = [t('auth.signup.step1'), t('auth.signup.step2')];

    const selectType = (val: UserType) => {
        setUserType(val);
        handleInputChange('user_type', val);
    };

    return (
        <AuthShell
            wide
            title={t('auth.registerTitle')}
            subtitle={t('auth.registerMuted')}
            footer={<>{t('auth.alreadyRegistered')}{' '}<Link href="/auth/login" className="font-bold text-primary-700 no-underline hover:underline">{t('auth.loginButton')}</Link></>}
        >
            {/* Étapes */}
            <ol className="m-0 mb-8 flex list-none items-center gap-3 p-0" aria-label={t('auth.signup.progress', { step, total: 2 })}>
                {steps.map((label, i) => {
                    const n = i + 1;
                    const done = step > n;
                    const current = step === n;
                    return (
                        <React.Fragment key={label}>
                            {i > 0 && <li aria-hidden="true" className={cn('h-0.5 flex-1 rounded-full transition-colors duration-300', step > i ? 'bg-primary-500' : 'bg-line')} />}
                            <li className="flex items-center gap-2.5" aria-current={current ? 'step' : undefined}>
                                <span className={cn('flex size-8 items-center justify-center rounded-full text-[0.85rem] font-bold transition-colors duration-300',
                                    done ? 'bg-primary-600 text-white' : current ? 'bg-primary-100 text-primary-700 ring-2 ring-primary-500' : 'bg-gray-100 text-faint')}>
                                    {done ? <i className="fas fa-check text-[0.75rem]" /> : n}
                                </span>
                                <span className={cn('text-[0.88rem] font-semibold max-sm:hidden', current || done ? 'text-strong' : 'text-faint')}>{label}</span>
                            </li>
                        </React.Fragment>
                    );
                })}
            </ol>

            <form onSubmit={handleSignup}>
                <AnimatePresence mode="wait">
                    {step === 1 ? (
                        <motion.div
                            key="step1"
                            variants={itemVariants}
                            initial="hidden"
                            animate="visible"
                            exit="exit"
                            transition={{ duration: 0.25 }}
                            className="grid grid-cols-1 gap-5 sm:grid-cols-2"
                        >
                            {/* Type de compte */}
                            <fieldset className="m-0 border-none p-0 sm:col-span-2">
                                <legend className="mb-2 p-0 text-[0.85rem] font-semibold text-body">{t('auth.signup.accountType')}</legend>
                                <div className="grid grid-cols-2 gap-3">
                                    {[
                                        { value: UserType.PERSON, icon: 'fas fa-user', title: t('auth.signup.person'), desc: t('auth.signup.personDesc') },
                                        { value: UserType.ORGANIZATION, icon: 'fas fa-building', title: t('auth.signup.organization'), desc: t('auth.signup.organizationDesc') },
                                    ].map((o) => {
                                        const active = userType === o.value;
                                        return (
                                            <button
                                                key={o.value}
                                                type="button"
                                                role="radio"
                                                aria-checked={active}
                                                onClick={() => selectType(o.value)}
                                                className={cn('flex cursor-pointer items-start gap-3 rounded-xl border border-solid bg-surface p-4 text-left transition-all duration-200',
                                                    active ? 'border-primary-500 shadow-[0_0_0_4px_rgb(106_27_154/0.12)]' : 'border-line shadow-card hover:border-gray-300')}
                                            >
                                                <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-lg', active ? 'bg-primary-600 text-white' : 'bg-gray-100 text-muted')}>
                                                    <i className={o.icon} aria-hidden="true" />
                                                </span>
                                                <span className="min-w-0">
                                                    <span className="block text-[0.92rem] font-bold text-strong">{o.title}</span>
                                                    <span className="block text-[0.78rem] leading-snug text-muted max-sm:hidden">{o.desc}</span>
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </fieldset>

                            {isPerson ? (
                                <>
                                    <Field label={t('auth.signup.firstname')} htmlFor="firstname">
                                        <TextInput id="firstname" icon="far fa-user" autoComplete="given-name" onChange={(e) => handleInputChange('user_firstname', e.target.value)} value={formData.user_firstname || ''} required />
                                    </Field>
                                    <Field label={t('auth.signup.lastname')} htmlFor="lastname">
                                        <TextInput id="lastname" icon="far fa-user" autoComplete="family-name" onChange={(e) => handleInputChange('user_lastname', e.target.value)} value={formData.user_lastname || ''} required />
                                    </Field>
                                </>
                            ) : (
                                <Field label={t('auth.signup.orgName')} htmlFor="orgname" className="sm:col-span-2">
                                    <TextInput id="orgname" icon="far fa-building" autoComplete="organization" placeholder={t('auth.signup.orgNamePlaceholder')} onChange={(e) => handleInputChange('organization_name', e.target.value)} value={formData.organization_name || ''} required />
                                </Field>
                            )}

                            <Field label={t('auth.signup.domain')} htmlFor="domain">
                                <TextInput id="domain" icon="fas fa-briefcase" placeholder={t('auth.signup.domainPlaceholder')} onChange={(e) => handleInputChange('domain', e.target.value)} value={formData.domain || ''} required />
                            </Field>
                            <Field label={t('auth.signup.email')} htmlFor="email">
                                <TextInput id="email" type="email" icon="far fa-envelope" autoComplete="email" placeholder={t('auth.identifierPlaceholder')} onChange={(e) => handleInputChange('email', e.target.value)} value={formData.email || ''} required />
                            </Field>
                            <Field label={t('auth.signup.phone')} htmlFor="phone" hint={t('auth.signup.phoneHint')} className="sm:col-span-2">
                                <TextInput id="phone" type="tel" inputMode="numeric" icon="fas fa-phone" autoComplete="tel-national" placeholder="6XXXXXXXX" maxLength={9} onChange={(e) => handleInputChange('contact', e.target.value.replace(/\D/g, ''))} value={formData.contact || ''} required />
                            </Field>

                            <div className="sm:col-span-2">
                                <SubmitButton type="button" onClick={nextStep}>
                                    {t('auth.signup.next')} <i className="fas fa-arrow-right text-[0.85rem]" aria-hidden="true" />
                                </SubmitButton>
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="step2"
                            variants={itemVariants}
                            initial="hidden"
                            animate="visible"
                            exit="exit"
                            transition={{ duration: 0.25 }}
                            className="grid grid-cols-1 gap-5 sm:grid-cols-2"
                        >
                            {isPerson && (
                                <Field label={t('auth.signup.occupation')} htmlFor="occupation" className="sm:col-span-2">
                                    <TextInput id="occupation" icon="fas fa-graduation-cap" autoComplete="organization-title" placeholder={t('auth.signup.occupationPlaceholder')} onChange={(e) => handleInputChange('occupation', e.target.value)} value={formData.occupation || ''} required />
                                </Field>
                            )}

                            <Field label={t('auth.signup.location')} htmlFor="location" className="sm:col-span-2">
                                <TextInput id="location" icon="fas fa-location-dot" autoComplete="address-level2" placeholder={t('auth.signup.locationPlaceholder')} onChange={(e) => handleInputChange('location', e.target.value)} value={formData.location || ''} required />
                            </Field>

                            <Field label={t('auth.signup.description')} htmlFor="description" className="sm:col-span-2">
                                <TextArea id="description" rows={3} placeholder={t('auth.signup.descriptionPlaceholder')} onChange={(e) => handleInputChange('description', e.target.value)} value={formData.description || ''} required />
                            </Field>

                            {/* Photo / logo */}
                            <Field label={isPerson ? t('auth.signup.photo') : t('auth.signup.logo')} htmlFor="logo" className="sm:col-span-2">
                                <label htmlFor="logo" className={cn('flex cursor-pointer items-center gap-4 rounded-xl border border-dashed bg-surface p-4 transition-colors duration-200',
                                    formData.user_logo ? 'border-emerald-300 bg-emerald-50/50' : 'border-gray-300 hover:border-primary-400 hover:bg-primary-50/40')}>
                                    {formData.user_logo ? (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={formData.user_logo} alt="" className="size-12 rounded-full object-cover" />
                                    ) : (
                                        <span className="flex size-12 items-center justify-center rounded-full bg-primary-50 text-primary-600">
                                            <i className={uploading ? 'fas fa-spinner animate-spin' : 'fas fa-cloud-arrow-up'} aria-hidden="true" />
                                        </span>
                                    )}
                                    <span className="min-w-0">
                                        <span className="block text-[0.9rem] font-semibold text-strong">
                                            {uploading ? t('auth.signup.uploading') : formData.user_logo ? t('auth.signup.imageReady') : t('auth.signup.chooseImage')}
                                        </span>
                                        <span className="block text-[0.78rem] text-muted">{t('auth.signup.imageHint')}</span>
                                    </span>
                                </label>
                                <input id="logo" type="file" accept="image/*" onChange={handleImageUpload} className="sr-only" />
                            </Field>

                            <Field label={t('auth.password')} htmlFor="password" className="sm:col-span-2">
                                <PasswordInput id="password" autoComplete="new-password" value={formData.password || ''} onChange={(e) => handleInputChange('password', e.target.value)} required />
                                {/* Jauge de robustesse */}
                                <div className="mt-1 flex items-center gap-3">
                                    <div className="grid flex-1 grid-cols-5 gap-1">
                                        {[0, 1, 2, 3, 4].map((i) => (
                                            <span key={i} className={cn('h-1.5 rounded-full transition-colors duration-300', i < score ? strength.color : 'bg-gray-200')} />
                                        ))}
                                    </div>
                                    {score > 0 && <span className={cn('text-[0.78rem] font-semibold', strength.text)}>{strength.label}</span>}
                                </div>
                                <ul className="m-0 mt-1 grid list-none grid-cols-2 gap-x-4 gap-y-1 p-0 sm:grid-cols-3">
                                    {checks.map((c) => (
                                        <li key={c.text} className={cn('flex items-center gap-1.5 text-[0.78rem] transition-colors', c.met ? 'text-emerald-600' : 'text-faint')}>
                                            <i className={c.met ? 'fas fa-circle-check' : 'far fa-circle'} aria-hidden="true" /> {c.text}
                                        </li>
                                    ))}
                                </ul>
                            </Field>

                            <Field
                                label={t('auth.signup.confirm')}
                                htmlFor="confirm"
                                className="sm:col-span-2"
                                error={confirmPassword && formData.password !== confirmPassword ? t('auth.errors.passwordMismatch') : undefined}
                                hint={confirmPassword && formData.password === confirmPassword
                                    ? <span className="text-emerald-600"><i className="fas fa-check" /> {t('auth.signup.passwordsMatch')}</span> : undefined}
                            >
                                <PasswordInput id="confirm" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
                            </Field>

                            <div className="flex gap-3 sm:col-span-2">
                                <button
                                    type="button"
                                    onClick={prevStep}
                                    className="flex h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-solid border-line bg-surface font-bold text-body shadow-card hover:border-gray-300"
                                >
                                    <i className="fas fa-arrow-left text-[0.85rem]" aria-hidden="true" /> {t('auth.back')}
                                </button>
                                <SubmitButton className="flex-[2]" loading={loading} loadingLabel={t('auth.signup.creating')} disabled={uploading}>
                                    {t('auth.registerButton')}
                                </SubmitButton>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </form>
        </AuthShell>
    );
}
