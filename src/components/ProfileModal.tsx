import React, { useState, useEffect, useRef, useCallback } from 'react';
import { X, User, Camera, Check, Trash2, LogOut, AlertTriangle } from 'lucide-react';
import { auth } from '../lib/firebase';
import { signOut, deleteUser } from 'firebase/auth';
import { useSolarViewModel } from '../hooks/useSolarViewModel';
import Cropper from 'react-easy-crop';
import { motion, AnimatePresence } from 'motion/react';

const getCroppedImg = async (
  imageSrc: string,
  pixelCrop: { x: number; y: number; width: number; height: number }
): Promise<string> => {
  const image = new Image();
  image.src = imageSrc;
  await new Promise((resolve) => { image.onload = resolve; });

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) return '';

  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height
  );

  return canvas.toDataURL('image/jpeg');
};

export default function ProfileModal({ vm, onClose }: { vm: ReturnType<typeof useSolarViewModel>, onClose: () => void }) {
  const profile = vm.userProfile;
  const [name, setName] = useState(profile?.name || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [dob, setDob] = useState(profile?.dob || '');
  const [systemSizeKw, setSystemSizeKw] = useState(profile?.systemSizeKw?.toString() || '');
  const [energyTariff, setEnergyTariff] = useState(profile?.energyTariff?.toString() || '');
  const [photoUrl, setPhotoUrl] = useState(profile?.photoUrl || '');
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<any>(null);

  useEffect(() => {
    if (profile) {
      setName(profile.name || '');
      setPhone(profile.phone || '');
      setDob(profile.dob || '');
      setSystemSizeKw(profile.systemSizeKw?.toString() || '');
      setEnergyTariff(profile.energyTariff?.toString() || '');
      setPhotoUrl(profile.photoUrl || '');
    }
  }, [profile]);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImageToCrop(reader.result as string);
        setCrop({ x: 0, y: 0 });
        setZoom(1);
      };
      reader.readAsDataURL(file);
    }
  };

  const onCropComplete = useCallback((croppedArea: any, croppedAreaPixels: any) => {
    setCroppedAreaPixels(croppedAreaPixels);
  }, []);

  const handleCropConfirm = async () => {
    if (imageToCrop && croppedAreaPixels) {
      const croppedImg = await getCroppedImg(imageToCrop, croppedAreaPixels);
      setPhotoUrl(croppedImg);
      setImageToCrop(null);
    }
  };

  const handleCropCancel = () => {
    setImageToCrop(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await vm.updateUserProfile({ 
        name, 
        phone, 
        dob, 
        photoUrl,
        systemSizeKw: systemSizeKw ? parseFloat(systemSizeKw) : undefined,
        energyTariff: energyTariff ? parseFloat(energyTariff) : undefined
      });
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      onClose();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-theme-bg/80 backdrop-blur-md pointer-events-auto"
    >
      {imageToCrop ? (
        <motion.div 
          initial={{ scale: 0.9, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.9, y: 20 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
          className="bg-theme-surface border border-theme-border rounded-[24px] p-6 w-full max-w-sm shadow-2xl relative flex flex-col"
        >
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-[18px] font-bold text-theme-text">Crop Image</h2>
            <button onClick={handleCropCancel} className="text-theme-text-muted hover:text-theme-accent transition-colors">
              <X size={18} />
            </button>
          </div>
          <div className="relative w-full h-[300px] mb-4 bg-theme-bg rounded-[12px] overflow-hidden">
            <Cropper
              image={imageToCrop}
              crop={crop}
              zoom={zoom}
              aspect={1}
              cropShape="round"
              showGrid={false}
              onCropChange={setCrop}
              onCropComplete={onCropComplete}
              onZoomChange={setZoom}
            />
          </div>
          <div className="flex items-center gap-2 mb-4">
            <span className="text-[12px] text-theme-text-muted">Zoom</span>
            <button 
              type="button" 
              onClick={() => setZoom(Math.max(1, zoom - 0.1))} 
              className="w-6 h-6 flex items-center justify-center rounded-full bg-theme-bg border border-theme-border text-theme-text font-bold hover:bg-theme-bg/80"
            >
              -
            </button>
            <input
              type="range"
              value={zoom}
              min={1}
              max={3}
              step={0.1}
              aria-labelledby="Zoom"
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full accent-theme-accent"
            />
            <button 
              type="button" 
              onClick={() => setZoom(Math.min(3, zoom + 0.1))} 
              className="w-6 h-6 flex items-center justify-center rounded-full bg-theme-bg border border-theme-border text-theme-text font-bold hover:bg-theme-bg/80"
            >
              +
            </button>
          </div>
          <motion.button 
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleCropConfirm}
            className="w-full py-3 bg-gradient-to-r from-theme-accent to-[#FDE68A] text-theme-accent-text font-bold uppercase tracking-widest rounded-[14px] hover:shadow-[0_0_20px_rgba(255,215,0,0.3)] transition-all"
          >
             Confirm Crop
          </motion.button>
        </motion.div>
      ) : (
      <motion.div 
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
        className="bg-theme-surface border border-theme-border rounded-[24px] p-6 w-full max-w-sm shadow-2xl relative max-h-[85vh] overflow-y-auto scrollbar-hide"
      >
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-theme-text-muted hover:text-theme-accent bg-theme-bg rounded-full p-1 border border-theme-border transition-colors"
        >
          <X size={18} />
        </button>
        
        <div className="flex items-center gap-4 mb-6">
          <div className="flex flex-col items-center gap-2">
            <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
              <div className="w-16 h-16 rounded-full bg-theme-accent/20 border-2 border-theme-accent/30 flex items-center justify-center text-theme-accent overflow-hidden">
                {photoUrl ? (
                  <img src={photoUrl} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <User size={30} />
                )}
              </div>
              <div className="absolute inset-0 bg-black/60 rounded-full flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Camera size={16} className="text-theme-text mb-0.5" />
                <span className="text-[9px] text-theme-text font-medium uppercase tracking-wider">Edit</span>
              </div>
            </div>
            {photoUrl && (
              <button 
                type="button" 
                onClick={() => setPhotoUrl('')} 
                className="text-theme-red hover:text-red-400 text-[10px] flex items-center gap-1 transition-colors"
              >
                <Trash2 size={10} /> Remove
              </button>
            )}
          </div>
          <input 
            type="file" 
            accept="image/*" 
            ref={fileInputRef} 
            className="hidden" 
            onChange={handlePhotoChange} 
          />
          <div className="self-center">
            <h2 className="text-[20px] font-bold text-theme-text">{name || 'Your Profile'}</h2>
            <p className="text-[13px] text-theme-text-muted">{profile?.email || auth.currentUser?.email}</p>
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-[12px] font-medium text-theme-text-muted mb-2 ml-1">
            Or choose a default avatar
          </label>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {[
              'https://api.dicebear.com/7.x/micah/svg?seed=Alex&mouth=smile,laughing',
              'https://api.dicebear.com/7.x/micah/svg?seed=Sam&mouth=smile,laughing',
              'https://api.dicebear.com/7.x/micah/svg?seed=Jordan&mouth=smile,laughing',
              'https://api.dicebear.com/7.x/micah/svg?seed=Taylor&mouth=smile,laughing',
              'https://api.dicebear.com/7.x/micah/svg?seed=Casey&mouth=smile,laughing',
              'https://api.dicebear.com/7.x/micah/svg?seed=Riley&mouth=smile,laughing'
            ].map((url) => (
              <button
                key={url}
                type="button"
                onClick={() => setPhotoUrl(url)}
                className={`w-12 h-12 rounded-full border-2 overflow-hidden shrink-0 transition-all hover:scale-105 ${photoUrl === url ? 'border-theme-accent' : 'border-transparent'}`}
              >
                <img src={url} alt="Avatar option" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSave} className="flex flex-col gap-4 pb-24">
          <div>
            <label className="block text-[12px] font-medium text-theme-text-muted mb-1 ml-1 cursor-pointer" htmlFor="profile-name">
              Full Name
            </label>
            <input 
              id="profile-name"
              type="text" 
              value={name} 
              onChange={(e) => setName(e.target.value)} 
              className="w-full px-4 py-2.5 bg-theme-bg border border-theme-border rounded-xl focus:outline-none focus:border-theme-accent text-theme-text text-[16px] sm:text-[14px]"
              placeholder="e.g. John Doe"
            />
          </div>
          
          <div>
            <label className="block text-[12px] font-medium text-theme-text-muted mb-1 ml-1 cursor-pointer" htmlFor="profile-phone">
              Phone Number
            </label>
            <input 
              id="profile-phone"
              type="tel" 
              value={phone} 
              onChange={(e) => setPhone(e.target.value)} 
              className="w-full px-4 py-2.5 bg-theme-bg border border-theme-border rounded-xl focus:outline-none focus:border-theme-accent text-theme-text text-[16px] sm:text-[14px]"
              placeholder="e.g. +1 234 567 890"
            />
          </div>

          <div>
            <label className="block text-[12px] font-medium text-theme-text-muted mb-1 ml-1 cursor-pointer" htmlFor="profile-dob">
              Date of Birth
            </label>
            <input 
              id="profile-dob"
              type="date" 
              value={dob} 
              onChange={(e) => setDob(e.target.value)} 
              className="w-full px-4 py-2.5 bg-theme-bg border border-theme-border rounded-xl focus:outline-none focus:border-theme-accent text-theme-text text-[16px] sm:text-[14px] [color-scheme:dark]"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-medium text-theme-text-muted mb-1 ml-1 cursor-pointer" htmlFor="profile-system-size">
                System Size (kW)
              </label>
              <input 
                id="profile-system-size"
                type="number" 
                step="0.1"
                value={systemSizeKw} 
                onChange={(e) => setSystemSizeKw(e.target.value)} 
                className="w-full px-4 py-2.5 bg-theme-bg border border-theme-border rounded-xl focus:outline-none focus:border-theme-accent text-theme-text text-[16px] sm:text-[14px]"
                placeholder="e.g. 5.5"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-theme-text-muted mb-1 ml-1 cursor-pointer" htmlFor="profile-energy-tariff">
                Tariff ({profile?.currency || 'KWh'}) {profile?.bescomConnected && '(BESCOM Synced)'}
              </label>
              <input 
                id="profile-energy-tariff"
                type="number"
                step="0.01" 
                value={energyTariff} 
                onChange={(e) => setEnergyTariff(e.target.value)} 
                disabled={profile?.bescomConnected}
                className={`w-full px-4 py-2.5 bg-theme-bg border border-theme-border rounded-xl focus:outline-none focus:border-theme-accent text-theme-text text-[16px] sm:text-[14px] ${profile?.bescomConnected ? 'opacity-60 cursor-not-allowed bg-theme-border/50' : ''}`}
                placeholder="e.g. 0.15"
              />
            </div>
          </div>

          <div className="flex flex-col gap-3 mt-4">
            <motion.button 
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit" 
              disabled={saving}
              className="w-full py-3.5 bg-gradient-to-r from-theme-accent to-[#FDE68A] text-[#2d1b00] font-bold uppercase tracking-widest rounded-[14px] hover:shadow-[0_0_20px_rgba(255,215,0,0.3)] transition-all disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </motion.button>
            <motion.button 
              whileHover={{ scale: 1.02, backgroundColor: 'rgba(239,68,68,0.1)' }}
              whileTap={{ scale: 0.98 }}
              type="button" 
              onClick={handleSignOut}
              className="w-full py-3 bg-transparent border border-theme-border text-theme-text-muted font-bold uppercase tracking-widest rounded-[14px] hover:text-theme-text transition-all"
            >
              <div className="flex items-center justify-center gap-2">
                <LogOut size={16} /> Sign Out
              </div>
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02, backgroundColor: 'rgba(239,68,68,0.1)' }}
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="w-full py-3 bg-transparent border border-theme-red/30 text-theme-red/70 font-bold uppercase tracking-widest rounded-[14px] hover:border-theme-red hover:text-theme-red transition-all mt-1"
            >
              <div className="flex items-center justify-center gap-2 text-[12px]">
                <Trash2 size={14} /> Delete Account
              </div>
            </motion.button>
          </div>
        </form>

        <AnimatePresence>
          {showDeleteConfirm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-theme-bg/95 backdrop-blur-md"
            >
              <div className="bg-theme-surface border border-theme-border rounded-[24px] p-6 max-w-[320px] w-full shadow-2xl relative text-center">
                <div className="w-16 h-16 bg-theme-red/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-theme-red/20">
                  <AlertTriangle className="text-theme-red" size={32} />
                </div>
                <h3 className="text-[18px] font-bold text-theme-text mb-2">Delete Account?</h3>
                <p className="text-theme-text-muted text-[13px] mb-6 leading-relaxed">
                  This will permanently remove your profile, settings, and all logged energy data. This cannot be undone.
                </p>
                <div className="flex flex-col gap-3">
                  <button
                    onClick={async () => {
                      try {
                        setIsDeleting(true);
                        await vm.deleteUserData();
                        if (auth.currentUser) {
                          await deleteUser(auth.currentUser);
                        }
                        onClose();
                      } catch (e: any) {
                        alert('Error: ' + e?.message);
                        setIsDeleting(false);
                        setShowDeleteConfirm(false);
                      }
                    }}
                    disabled={isDeleting}
                    className="w-full bg-theme-red text-[#FCFBF4] rounded-[14px] py-3.5 text-[14px] font-bold uppercase tracking-widest transition-all hover:opacity-90 disabled:opacity-50"
                  >
                    {isDeleting ? 'Deleting...' : 'Delete Everything'}
                  </button>
                  <button
                    onClick={() => setShowDeleteConfirm(false)}
                    disabled={isDeleting}
                    className="w-full bg-transparent border border-theme-border text-theme-text rounded-[14px] py-3 text-[13px] font-medium transition-colors hover:bg-theme-surface-elevated disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
      )}
    </motion.div>
  );
}
