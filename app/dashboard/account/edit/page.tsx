"use client";
import React, { useState, useEffect, ChangeEvent } from 'react';
import SmartImage from '@/components/SmartImage';
import { useTranslation } from '@/components/I18nProvider';
import { userService } from '@/lib/services';
import { UserResponseDTO, UserType, UpdateProfileRequestDTO } from '@/lib/types/api';
import { motion } from 'framer-motion';
import PageTransition from '@/components/PageTransition';
import { useToast } from '@/components/ToastProvider';

export default function EditProfilePage() {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [user, setUser] = useState<UserResponseDTO | null>(null);
  const [formData, setFormData] = useState<UpdateProfileRequestDTO>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [passwords, setPasswords] = useState({
    current: '',
    new: '',
    confirm: ''
  });

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const data = await userService.getCurrentUser();
        setUser(data);

        // LOCATION PARSING HACK
        let description = data.description || '';
        let location = data.location || '';

        if (data.user_type === UserType.PERSON && !location) {
          const match = description.match(/(.*)\s\[Location:\s(.*)\]$/);
          if (match) {
            description = match[1];
            location = match[2];
          }
        }

        setFormData({
          user_firstname: data.user_firstname || '',
          user_lastname: data.user_lastname || '',
          email: data.email || '',
          contact: data.contact || '',
          domain: data.domain || '',
          description: description, // Clean description
          occupation: data.occupation || '',
          location: location, // Extracted location
          user_logo: data.user_logo || ''
        });
      } catch (err: any) {
        showToast('Erreur lors de la récupération du profil.', 'error');
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [showToast]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `profiles/${fileName}`;

      const { supabase } = await import('@/lib/supabase'); // chargé à la demande
      const { error: uploadError } = await supabase.storage
        .from('yowyob_feedback')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('yowyob_feedback')
        .getPublicUrl(filePath);

      setFormData(prev => ({ ...prev, user_logo: publicUrl }));
      showToast('Image téléchargée avec succès !', 'success');
    } catch (err: any) {
      showToast(err.message || 'Erreur lors du téléchargement de l\'image', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const updateData: UpdateProfileRequestDTO = {};
      let hasChanges = false;

      const normalize = (val: string | null | undefined) => (val || '').trim();

      const hasChanged = (newVal: string | undefined, oldVal: string | undefined | null) => {
        return normalize(newVal) !== normalize(oldVal);
      };

      if (user) {
        if (hasChanged(formData.user_firstname, user.user_firstname)) { updateData.user_firstname = formData.user_firstname; hasChanges = true; }
        if (hasChanged(formData.user_lastname, user.user_lastname)) { updateData.user_lastname = formData.user_lastname; hasChanges = true; }
        if (hasChanged(formData.email, user.email)) { updateData.email = formData.email; hasChanges = true; }
        if (hasChanged(formData.contact, user.contact)) { updateData.contact = formData.contact; hasChanges = true; }
        if (hasChanged(formData.domain, user.domain)) { updateData.domain = formData.domain; hasChanges = true; }
        if (hasChanged(formData.occupation, user.occupation)) { updateData.occupation = formData.occupation; hasChanges = true; }
        if (formData.user_logo !== user.user_logo) { updateData.user_logo = formData.user_logo; hasChanges = true; }

        // SPECIAL HANDLING FOR DESCRIPTION + LOCATION
        let finalDescription = formData.description;
        if (user.user_type === UserType.PERSON && formData.location) {
          // Append location if provided
          finalDescription = `${formData.description} [Location: ${formData.location}]`;
        }

        // We compare against the ORIGINAL DB VALUE which contains the location tag (if any)
        // Or we just force update if we constructed a new description
        if (hasChanged(finalDescription, user.description)) {
          updateData.description = finalDescription;
          hasChanges = true;
        }

        // Only update location field directly if it's an organization (backward compat)
        if (user.user_type === UserType.ORGANIZATION) {
          if (hasChanged(formData.location, user.location)) { updateData.location = formData.location; hasChanges = true; }
        }
      }

      if (!hasChanges) {
        showToast('Aucune modification détectée.', 'info');
        setSaving(false);
        return;
      }

      await userService.updateProfile(updateData);

      const updatedUser = await userService.getCurrentUser();
      setUser(updatedUser);

      showToast('Profil mis à jour avec succès !', 'success');
    } catch (err: any) {
      showToast(err.message || 'Erreur lors de la mise à jour du profil', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (passwords.new !== passwords.confirm) {
      showToast('Les mots de passe ne correspondent pas', 'error');
      return;
    }

    if (passwords.new.length < 8) {
      showToast('Le mot de passe doit contenir au moins 8 caractères', 'error');
      return;
    }

    setSaving(true);

    try {
      await userService.updateProfile({ password: passwords.new });
      showToast('Mot de passe mis à jour avec succès !', 'success');
      setPasswords({ current: '', new: '', confirm: '' });
    } catch (err: any) {
      showToast(err.message || 'Erreur lors de la mise à jour du mot de passe', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <motion.div className="text-[3rem] text-[#6A1B9A]"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        >
          <i className="fas fa-spinner"></i>
        </motion.div>
      </div>
    );
  }

  const isPerson = user?.user_type === UserType.PERSON;

  return (
    <PageTransition>
      <div className="mb-[30px]">
        <div className="flex items-center [&_h1]:text-[1.8rem] [&_h1]:font-semibold [&_h1]:text-ink max-sm:[&_h1]:text-2xl">
          <h1>
            <i className="fas fa-user-edit mr-3 text-[#6A1B9A]"></i>
            Modifier mon profil
          </h1>
        </div>
      </div>


      <div className="mx-auto max-w-[1200px] p-8 max-md:p-0">

        <form onSubmit={handleProfileSubmit}>
          <div className="mb-8 grid grid-cols-2 gap-8 max-[992px]:grid-cols-1 max-md:gap-5">
            {/* Avatar Section */}
            <div className="rounded-2xl border border-solid border-brand/10 bg-white p-8 shadow-[0_8px_24px_rgba(106,27,154,0.08)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(106,27,154,0.12)] max-sm:p-5 col-span-full">
              <div className="mb-6 flex items-center gap-3 border-b-2 border-solid border-[#f0f0f0] pb-4 [&_h2]:m-0 [&_h2]:text-[1.4rem] [&_h2]:font-bold [&_h2]:text-ink [&_i]:text-2xl [&_i]:text-brand">
                <i className="fas fa-image"></i>
                <h2>Photo de profil</h2>
              </div>
              <div className="mb-6 flex items-center gap-8 rounded-xl bg-linear-135 from-[#f9f7ff] to-white p-6 max-sm:flex-col max-sm:gap-4 max-sm:text-center">
                <div className="relative size-[120px] shrink-0 overflow-hidden rounded-full border-4 border-solid border-brand shadow-[0_8px_20px_rgba(106,27,154,0.2)]">
                  <SmartImage className="object-cover"
                    src={formData.user_logo}
                    alt="Avatar"
                    fill
                    sizes="120px"
                  />
                </div>
                <div>
                  <label htmlFor="avatar-upload" className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] border-none bg-linear-135 from-brand to-brand-light px-6 py-3 font-semibold text-white transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(106,27,154,0.3)]">
                    <i className="fas fa-cloud-upload-alt"></i>
                    {uploading ? 'Téléchargement...' : 'Changer la photo'}
                  </label>
                  <input className="hidden"
                    id="avatar-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    disabled={uploading}
                  />
                  <p className="mt-2.5 text-[#666] text-[0.9rem]">
                    JPG, PNG ou GIF. Max 5MB.
                  </p>
                </div>
              </div>
            </div>

            {/* Personal Info */}
            <div className="rounded-2xl border border-solid border-brand/10 bg-white p-8 shadow-[0_8px_24px_rgba(106,27,154,0.08)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(106,27,154,0.12)] max-sm:p-5">
              <div className="mb-6 flex items-center gap-3 border-b-2 border-solid border-[#f0f0f0] pb-4 [&_h2]:m-0 [&_h2]:text-[1.4rem] [&_h2]:font-bold [&_h2]:text-ink [&_i]:text-2xl [&_i]:text-brand">
                <i className="fas fa-id-card"></i>
                <h2>Informations personnelles</h2>
              </div>

              {isPerson ? (
                <>
                  <div className="mb-6 [&_label]:mb-2 [&_label]:block [&_label]:text-[0.95rem] [&_label]:font-semibold [&_label]:text-ink [&_input]:w-full [&_input]:rounded-[10px] [&_input]:border-2 [&_input]:border-solid [&_input]:border-mist [&_input]:px-4 [&_input]:py-3 [&_input]:text-base [&_input]:transition-all [&_input]:duration-300 [&_input:focus]:border-brand [&_input:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_input:focus]:outline-none [&_textarea]:min-h-[120px] [&_textarea]:w-full [&_textarea]:resize-y [&_textarea]:rounded-[10px] [&_textarea]:border-2 [&_textarea]:border-solid [&_textarea]:border-mist [&_textarea]:px-4 [&_textarea]:py-3 [&_textarea]:text-base [&_textarea]:transition-all [&_textarea]:duration-300 [&_textarea:focus]:border-brand [&_textarea:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_textarea:focus]:outline-none">
                    <label>Prénom</label>
                    <input
                      type="text"
                      name="user_firstname"
                      value={formData.user_firstname || ''}
                      onChange={handleInputChange}
                      placeholder="Votre prénom"
                    />
                  </div>
                  <div className="mb-6 [&_label]:mb-2 [&_label]:block [&_label]:text-[0.95rem] [&_label]:font-semibold [&_label]:text-ink [&_input]:w-full [&_input]:rounded-[10px] [&_input]:border-2 [&_input]:border-solid [&_input]:border-mist [&_input]:px-4 [&_input]:py-3 [&_input]:text-base [&_input]:transition-all [&_input]:duration-300 [&_input:focus]:border-brand [&_input:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_input:focus]:outline-none [&_textarea]:min-h-[120px] [&_textarea]:w-full [&_textarea]:resize-y [&_textarea]:rounded-[10px] [&_textarea]:border-2 [&_textarea]:border-solid [&_textarea]:border-mist [&_textarea]:px-4 [&_textarea]:py-3 [&_textarea]:text-base [&_textarea]:transition-all [&_textarea]:duration-300 [&_textarea:focus]:border-brand [&_textarea:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_textarea:focus]:outline-none">
                    <label>Nom</label>
                    <input
                      type="text"
                      name="user_lastname"
                      value={formData.user_lastname || ''}
                      onChange={handleInputChange}
                      placeholder="Votre nom"
                    />
                  </div>
                  <div className="mb-6 [&_label]:mb-2 [&_label]:block [&_label]:text-[0.95rem] [&_label]:font-semibold [&_label]:text-ink [&_input]:w-full [&_input]:rounded-[10px] [&_input]:border-2 [&_input]:border-solid [&_input]:border-mist [&_input]:px-4 [&_input]:py-3 [&_input]:text-base [&_input]:transition-all [&_input]:duration-300 [&_input:focus]:border-brand [&_input:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_input:focus]:outline-none [&_textarea]:min-h-[120px] [&_textarea]:w-full [&_textarea]:resize-y [&_textarea]:rounded-[10px] [&_textarea]:border-2 [&_textarea]:border-solid [&_textarea]:border-mist [&_textarea]:px-4 [&_textarea]:py-3 [&_textarea]:text-base [&_textarea]:transition-all [&_textarea]:duration-300 [&_textarea:focus]:border-brand [&_textarea:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_textarea:focus]:outline-none">
                    <label>Occupation</label>
                    <input
                      type="text"
                      name="occupation"
                      value={formData.occupation || ''}
                      onChange={handleInputChange}
                      placeholder="Ex: Développeur, Designer..."
                    />
                  </div>
                  <div className="mb-6 [&_label]:mb-2 [&_label]:block [&_label]:text-[0.95rem] [&_label]:font-semibold [&_label]:text-ink [&_input]:w-full [&_input]:rounded-[10px] [&_input]:border-2 [&_input]:border-solid [&_input]:border-mist [&_input]:px-4 [&_input]:py-3 [&_input]:text-base [&_input]:transition-all [&_input]:duration-300 [&_input:focus]:border-brand [&_input:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_input:focus]:outline-none [&_textarea]:min-h-[120px] [&_textarea]:w-full [&_textarea]:resize-y [&_textarea]:rounded-[10px] [&_textarea]:border-2 [&_textarea]:border-solid [&_textarea]:border-mist [&_textarea]:px-4 [&_textarea]:py-3 [&_textarea]:text-base [&_textarea]:transition-all [&_textarea]:duration-300 [&_textarea:focus]:border-brand [&_textarea:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_textarea:focus]:outline-none">
                    <label>Localisation</label>
                    <input
                      type="text"
                      name="location"
                      value={formData.location || ''}
                      onChange={handleInputChange}
                      placeholder="Ex: Yaoundé, Cameroun"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="mb-6 [&_label]:mb-2 [&_label]:block [&_label]:text-[0.95rem] [&_label]:font-semibold [&_label]:text-ink [&_input]:w-full [&_input]:rounded-[10px] [&_input]:border-2 [&_input]:border-solid [&_input]:border-mist [&_input]:px-4 [&_input]:py-3 [&_input]:text-base [&_input]:transition-all [&_input]:duration-300 [&_input:focus]:border-brand [&_input:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_input:focus]:outline-none [&_textarea]:min-h-[120px] [&_textarea]:w-full [&_textarea]:resize-y [&_textarea]:rounded-[10px] [&_textarea]:border-2 [&_textarea]:border-solid [&_textarea]:border-mist [&_textarea]:px-4 [&_textarea]:py-3 [&_textarea]:text-base [&_textarea]:transition-all [&_textarea]:duration-300 [&_textarea:focus]:border-brand [&_textarea:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_textarea:focus]:outline-none">
                    <label>Nom de l'organisation</label>
                    <input
                      type="text"
                      name="user_lastname"
                      value={formData.user_lastname || ''}
                      onChange={handleInputChange}
                      placeholder="Nom de votre organisation"
                    />
                  </div>
                  <div className="mb-6 [&_label]:mb-2 [&_label]:block [&_label]:text-[0.95rem] [&_label]:font-semibold [&_label]:text-ink [&_input]:w-full [&_input]:rounded-[10px] [&_input]:border-2 [&_input]:border-solid [&_input]:border-mist [&_input]:px-4 [&_input]:py-3 [&_input]:text-base [&_input]:transition-all [&_input]:duration-300 [&_input:focus]:border-brand [&_input:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_input:focus]:outline-none [&_textarea]:min-h-[120px] [&_textarea]:w-full [&_textarea]:resize-y [&_textarea]:rounded-[10px] [&_textarea]:border-2 [&_textarea]:border-solid [&_textarea]:border-mist [&_textarea]:px-4 [&_textarea]:py-3 [&_textarea]:text-base [&_textarea]:transition-all [&_textarea]:duration-300 [&_textarea:focus]:border-brand [&_textarea:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_textarea:focus]:outline-none">
                    <label>Localisation</label>
                    <input
                      type="text"
                      name="location"
                      value={formData.location || ''}
                      onChange={handleInputChange}
                      placeholder="Ex: Yaoundé, Cameroun"
                    />
                  </div>
                </>
              )}
            </div>

            {/* Contact Info */}
            <div className="rounded-2xl border border-solid border-brand/10 bg-white p-8 shadow-[0_8px_24px_rgba(106,27,154,0.08)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(106,27,154,0.12)] max-sm:p-5">
              <div className="mb-6 flex items-center gap-3 border-b-2 border-solid border-[#f0f0f0] pb-4 [&_h2]:m-0 [&_h2]:text-[1.4rem] [&_h2]:font-bold [&_h2]:text-ink [&_i]:text-2xl [&_i]:text-brand">
                <i className="fas fa-address-book"></i>
                <h2>Coordonnées</h2>
              </div>

              <div className="mb-6 [&_label]:mb-2 [&_label]:block [&_label]:text-[0.95rem] [&_label]:font-semibold [&_label]:text-ink [&_input]:w-full [&_input]:rounded-[10px] [&_input]:border-2 [&_input]:border-solid [&_input]:border-mist [&_input]:px-4 [&_input]:py-3 [&_input]:text-base [&_input]:transition-all [&_input]:duration-300 [&_input:focus]:border-brand [&_input:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_input:focus]:outline-none [&_textarea]:min-h-[120px] [&_textarea]:w-full [&_textarea]:resize-y [&_textarea]:rounded-[10px] [&_textarea]:border-2 [&_textarea]:border-solid [&_textarea]:border-mist [&_textarea]:px-4 [&_textarea]:py-3 [&_textarea]:text-base [&_textarea]:transition-all [&_textarea]:duration-300 [&_textarea:focus]:border-brand [&_textarea:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_textarea:focus]:outline-none">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email || ''}
                  onChange={handleInputChange}
                  placeholder="votre@email.com"
                />
              </div>

              <div className="mb-6 [&_label]:mb-2 [&_label]:block [&_label]:text-[0.95rem] [&_label]:font-semibold [&_label]:text-ink [&_input]:w-full [&_input]:rounded-[10px] [&_input]:border-2 [&_input]:border-solid [&_input]:border-mist [&_input]:px-4 [&_input]:py-3 [&_input]:text-base [&_input]:transition-all [&_input]:duration-300 [&_input:focus]:border-brand [&_input:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_input:focus]:outline-none [&_textarea]:min-h-[120px] [&_textarea]:w-full [&_textarea]:resize-y [&_textarea]:rounded-[10px] [&_textarea]:border-2 [&_textarea]:border-solid [&_textarea]:border-mist [&_textarea]:px-4 [&_textarea]:py-3 [&_textarea]:text-base [&_textarea]:transition-all [&_textarea]:duration-300 [&_textarea:focus]:border-brand [&_textarea:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_textarea:focus]:outline-none">
                <label>Téléphone</label>
                <input
                  type="tel"
                  name="contact"
                  value={formData.contact || ''}
                  onChange={handleInputChange}
                  placeholder="+237 6XX XXX XXX"
                />
              </div>

              <div className="mb-6 [&_label]:mb-2 [&_label]:block [&_label]:text-[0.95rem] [&_label]:font-semibold [&_label]:text-ink [&_input]:w-full [&_input]:rounded-[10px] [&_input]:border-2 [&_input]:border-solid [&_input]:border-mist [&_input]:px-4 [&_input]:py-3 [&_input]:text-base [&_input]:transition-all [&_input]:duration-300 [&_input:focus]:border-brand [&_input:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_input:focus]:outline-none [&_textarea]:min-h-[120px] [&_textarea]:w-full [&_textarea]:resize-y [&_textarea]:rounded-[10px] [&_textarea]:border-2 [&_textarea]:border-solid [&_textarea]:border-mist [&_textarea]:px-4 [&_textarea]:py-3 [&_textarea]:text-base [&_textarea]:transition-all [&_textarea]:duration-300 [&_textarea:focus]:border-brand [&_textarea:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_textarea:focus]:outline-none">
                <label>Domaine d'activité</label>
                <input
                  type="text"
                  name="domain"
                  value={formData.domain || ''}
                  onChange={handleInputChange}
                  placeholder="Ex: Technologie, Éducation..."
                />
              </div>
            </div>

            {/* Description */}
            <div className="rounded-2xl border border-solid border-brand/10 bg-white p-8 shadow-[0_8px_24px_rgba(106,27,154,0.08)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(106,27,154,0.12)] max-sm:p-5 col-span-full">
              <div className="mb-6 flex items-center gap-3 border-b-2 border-solid border-[#f0f0f0] pb-4 [&_h2]:m-0 [&_h2]:text-[1.4rem] [&_h2]:font-bold [&_h2]:text-ink [&_i]:text-2xl [&_i]:text-brand">
                <i className="fas fa-align-left"></i>
                <h2>Description</h2>
              </div>

              <div className="mb-6 [&_label]:mb-2 [&_label]:block [&_label]:text-[0.95rem] [&_label]:font-semibold [&_label]:text-ink [&_input]:w-full [&_input]:rounded-[10px] [&_input]:border-2 [&_input]:border-solid [&_input]:border-mist [&_input]:px-4 [&_input]:py-3 [&_input]:text-base [&_input]:transition-all [&_input]:duration-300 [&_input:focus]:border-brand [&_input:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_input:focus]:outline-none [&_textarea]:min-h-[120px] [&_textarea]:w-full [&_textarea]:resize-y [&_textarea]:rounded-[10px] [&_textarea]:border-2 [&_textarea]:border-solid [&_textarea]:border-mist [&_textarea]:px-4 [&_textarea]:py-3 [&_textarea]:text-base [&_textarea]:transition-all [&_textarea]:duration-300 [&_textarea:focus]:border-brand [&_textarea:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_textarea:focus]:outline-none">
                <label>À propos de {isPerson ? 'vous' : 'votre organisation'}</label>
                <textarea
                  name="description"
                  value={formData.description || ''}
                  onChange={handleInputChange}
                  placeholder="Décrivez-vous en quelques mots..."
                  rows={5}
                />
              </div>
            </div>
          </div>

          <button type="submit" className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border-none bg-linear-135 from-brand to-brand-light px-7 py-3.5 text-[1.1rem] font-bold text-white transition-all duration-300 enabled:hover:-translate-y-0.5 enabled:hover:shadow-[0_12px_28px_rgba(106,27,154,0.4)] disabled:cursor-not-allowed disabled:opacity-60" disabled={saving}>
            {saving ? (
              <>
                <i className="fas fa-spinner fa-spin"></i>
                Enregistrement...
              </>
            ) : (
              <>
                <i className="fas fa-save"></i>
                Enregistrer les modifications
              </>
            )}
          </button>
        </form>

        {/* Password Section */}
        <form className="mt-[2rem]" onSubmit={handlePasswordSubmit}>
          <div className="rounded-2xl border border-solid border-brand/10 bg-white p-8 shadow-[0_8px_24px_rgba(106,27,154,0.08)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(106,27,154,0.12)] max-sm:p-5">
            <div className="mb-6 flex items-center gap-3 border-b-2 border-solid border-[#f0f0f0] pb-4 [&_h2]:m-0 [&_h2]:text-[1.4rem] [&_h2]:font-bold [&_h2]:text-ink [&_i]:text-2xl [&_i]:text-brand">
              <i className="fas fa-lock"></i>
              <h2>Modifier le mot de passe</h2>
            </div>

            <div className="mb-6 [&_label]:mb-2 [&_label]:block [&_label]:text-[0.95rem] [&_label]:font-semibold [&_label]:text-ink [&_input]:w-full [&_input]:rounded-[10px] [&_input]:border-2 [&_input]:border-solid [&_input]:border-mist [&_input]:px-4 [&_input]:py-3 [&_input]:text-base [&_input]:transition-all [&_input]:duration-300 [&_input:focus]:border-brand [&_input:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_input:focus]:outline-none [&_textarea]:min-h-[120px] [&_textarea]:w-full [&_textarea]:resize-y [&_textarea]:rounded-[10px] [&_textarea]:border-2 [&_textarea]:border-solid [&_textarea]:border-mist [&_textarea]:px-4 [&_textarea]:py-3 [&_textarea]:text-base [&_textarea]:transition-all [&_textarea]:duration-300 [&_textarea:focus]:border-brand [&_textarea:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_textarea:focus]:outline-none">
              <label>Nouveau mot de passe</label>
              <input
                type="password"
                value={passwords.new}
                onChange={(e) => setPasswords(prev => ({ ...prev, new: e.target.value }))}
                placeholder="Minimum 8 caractères"
              />
            </div>

            <div className="mb-6 [&_label]:mb-2 [&_label]:block [&_label]:text-[0.95rem] [&_label]:font-semibold [&_label]:text-ink [&_input]:w-full [&_input]:rounded-[10px] [&_input]:border-2 [&_input]:border-solid [&_input]:border-mist [&_input]:px-4 [&_input]:py-3 [&_input]:text-base [&_input]:transition-all [&_input]:duration-300 [&_input:focus]:border-brand [&_input:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_input:focus]:outline-none [&_textarea]:min-h-[120px] [&_textarea]:w-full [&_textarea]:resize-y [&_textarea]:rounded-[10px] [&_textarea]:border-2 [&_textarea]:border-solid [&_textarea]:border-mist [&_textarea]:px-4 [&_textarea]:py-3 [&_textarea]:text-base [&_textarea]:transition-all [&_textarea]:duration-300 [&_textarea:focus]:border-brand [&_textarea:focus]:shadow-[0_0_0_3px_rgba(106,27,154,0.1)] [&_textarea:focus]:outline-none">
              <label>Confirmer le mot de passe</label>
              <input
                type="password"
                value={passwords.confirm}
                onChange={(e) => setPasswords(prev => ({ ...prev, confirm: e.target.value }))}
                placeholder="Retapez votre mot de passe"
              />
            </div>

            <button type="submit" className="flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border-none bg-linear-135 from-brand to-brand-light px-7 py-3.5 text-[1.1rem] font-bold text-white transition-all duration-300 enabled:hover:-translate-y-0.5 enabled:hover:shadow-[0_12px_28px_rgba(106,27,154,0.4)] disabled:cursor-not-allowed disabled:opacity-60" disabled={saving}>
              {saving ? (
                <>
                  <i className="fas fa-spinner fa-spin"></i>
                  Mise à jour...
                </>
              ) : (
                <>
                  <i className="fas fa-key"></i>
                  Mettre à jour le mot de passe
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </PageTransition>
  );
}
