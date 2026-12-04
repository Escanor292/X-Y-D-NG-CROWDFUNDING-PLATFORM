"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save, X, Upload, Camera, Image as ImageIcon, Bell, Eye, EyeOff, LockKeyhole } from "lucide-react";
import Link from "next/link";
import SocialLinksEditor from "./SocialLinksEditor";
import AddressBook from "./AddressBook";
import { SocialLink } from "@/types/social";
import { normalizeNotificationSettings, normalizePrivacySettings, type NotificationSettings, type PrivacySettings } from "@/lib/profile-settings";

interface ProfileEditFormProps {
  user: {
    id: string;
    name: string | null;
    email: string;
    image: string | null;
    coverImage: string | null;
    bio: string | null;
    location: string | null;
    website: string | null;
    phone: string | null;
    shippingAddress: string | null;
    socialLinks?: any;
    role: string;
    privacySettings?: unknown;
    notificationSettings?: unknown;
  };
}

function PrivacyToggle({ label, description, value, disabled = false, onChange }: { label: string; description: string; value: boolean; disabled?: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className={`flex items-start justify-between gap-4 rounded-2xl border p-4 ${disabled ? 'border-gray-100 bg-gray-50' : 'border-gray-100 bg-white'}`}>
      <div className="flex items-start gap-3"><span className={`mt-1 ${value ? 'text-pgreen' : 'text-gray-400'}`}>{value ? <Eye size={18} /> : <EyeOff size={18} />}</span><div><p className="font-bold text-gray-900">{label}</p><p className="mt-1 text-xs leading-5 text-gray-500">{description}</p></div></div>
      <button type="button" role="switch" aria-checked={value} disabled={disabled} onClick={() => onChange(!value)} className={`relative h-6 w-11 shrink-0 rounded-full transition ${value ? 'bg-pgreen' : 'bg-gray-300'} ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}><span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition ${value ? 'left-6' : 'left-1'}`} /></button>
    </div>
  );
}

export default function ProfileEditForm({ user }: ProfileEditFormProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const [formData, setFormData] = useState({
    name: user.name || "",
    bio: user.bio || "",
    location: user.location || "",
    website: user.website || "",
    phone: user.phone || "",
    shippingAddress: user.shippingAddress || "",
    image: user.image || "",
    coverImage: user.coverImage || "",
    socialLinks: (user.socialLinks as SocialLink[]) || [],
    privacySettings: normalizePrivacySettings(user.role, user.privacySettings),
    notificationSettings: normalizeNotificationSettings(user.notificationSettings),
  });

  const isCreator = user.role === "CREATOR" || user.role === "CREATOR_PENDING" || user.role === "ADMIN";
  const privacySettings = formData.privacySettings as PrivacySettings;
  const notificationSettings = formData.notificationSettings as NotificationSettings;

  const handleFileUpload = async (file: File, type: "avatar" | "cover") => {
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file");
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must not exceed 5MB");
      return;
    }

    const setUploading = type === "avatar" ? setUploadingAvatar : setUploadingCover;
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Upload failed");
      }

      const data = await response.json();

      if (type === "avatar") {
        setFormData(prev => ({ ...prev, image: data.secure_url }));
        toast.success("Profile photo uploaded!");
      } else {
        setFormData(prev => ({ ...prev, coverImage: data.secure_url }));
        toast.success("Cover image uploaded!");
      }
    } catch (error) {
      toast.error("Something went wrong while uploading the image");
      console.error("Upload error:", error);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch("/api/profile/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, shippingAddress: undefined }),
      });

      if (!response.ok) {
        throw new Error("Update failed");
      }

      toast.success("Updated successfully!");
      router.push(`/profile/${user.id}`);
      router.refresh();
    } catch (error) {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Avatar & Cover Image Section */}
      <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-soft">
        <h2 className="font-display text-2xl font-bold text-dblue mb-2">
          Profile photo & cover image
        </h2>
        <p className="text-sm text-gray-500 mb-6">
          Update your images so your profile stands out.
        </p>

        <div className="space-y-8">
          {/* Avatar */}
          <div>
            <label className="mb-3 block text-sm font-bold text-dblue">
              Profile photo
            </label>

            <div className="flex items-start gap-6">
              {/* Avatar Preview */}
              <div className="relative">
                {formData.image ? (
                  <img
                    src={formData.image}
                    alt="Avatar"
                    className="h-24 w-24 rounded-full border-4 border-pgreen/10 object-cover"
                    onError={(e) => {
                      e.currentTarget.src = "";
                      toast.error("Invalid image URL");
                    }}
                  />
                ) : (
                  <div className="h-24 w-24 rounded-full border-4 border-pgreen/10 bg-pgreen/10 flex items-center justify-center">
                    <Camera size={32} className="text-pgreen" />
                  </div>
                )}
              </div>

              {/* Upload Controls */}
              <div className="flex-1 space-y-3">
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileUpload(file, "avatar");
                  }}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={uploadingAvatar}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 py-3 font-bold text-dblue transition hover:border-pgreen/30 hover:text-pgreen disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Upload size={18} />
                  {uploadingAvatar ? "Uploading..." : "Upload photo"}
                </button>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-200" />
                  </div>
                  <div className="relative flex justify-center">
                    <span className="bg-white px-2 text-xs text-gray-400">or</span>
                  </div>
                </div>

                <input
                  type="url"
                  value={formData.image}
                  onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                  className="h-12 w-full rounded-2xl border border-gray-200 bg-white px-4 text-gray-900 placeholder:text-gray-400 focus:border-pgreen focus:ring-pgreen/20 text-sm"
                  placeholder="Enter an image URL"
                />

                {formData.image && (
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, image: "" })}
                    className="text-xs font-medium text-red-600 hover:text-red-700"
                  >
                    Remove profile photo
                  </button>
                )}
              </div>
            </div>
            <p className="mt-2 text-xs text-gray-500">Recommended size: 400x400px, 5MB max</p>
          </div>

          {/* Cover Image */}
          <div>
            <label className="mb-3 block text-sm font-bold text-dblue">
              Cover image
            </label>

            {/* Cover Preview */}
            {formData.coverImage && (
              <div className="relative mb-3 h-40 overflow-hidden rounded-2xl border-2 border-pgreen/10">
                <img
                  src={formData.coverImage}
                  alt="Cover"
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = "";
                    toast.error("Invalid cover image URL");
                  }}
                />
              </div>
            )}

            {/* Upload Controls */}
            <div className="space-y-3">
              <input
                ref={coverInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file, "cover");
                }}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                disabled={uploadingCover}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 py-3 font-bold text-dblue transition hover:border-pgreen/30 hover:text-pgreen disabled:cursor-not-allowed disabled:opacity-60"
              >
                <ImageIcon size={18} />
                {uploadingCover ? "Uploading..." : "Upload cover"}
              </button>

              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-white px-2 text-xs text-gray-400">or</span>
                </div>
              </div>

              <input
                type="url"
                value={formData.coverImage}
                onChange={(e) => setFormData({ ...formData, coverImage: e.target.value })}
                className="h-12 w-full rounded-2xl border border-gray-200 bg-white px-4 text-gray-900 placeholder:text-gray-400 focus:border-pgreen focus:ring-pgreen/20 text-sm"
                placeholder="Enter a cover image URL"
              />

              {formData.coverImage && (
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, coverImage: "" })}
                  className="text-xs font-medium text-red-600 hover:text-red-700"
                >
                  Remove cover
                </button>
              )}
            </div>
            <p className="mt-2 text-xs text-gray-500">Recommended size: 1500x500px, 5MB max</p>
          </div>
        </div>
      </section>

      {/* Basic Information Section */}
      <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-soft">
        <h2 className="font-display text-2xl font-bold text-dblue mb-2">
          Basic info
        </h2>
        <p className="text-sm text-gray-500 mb-6">
          This information appears on your public profile.
        </p>

        <div className="space-y-6">
          {/* Name */}
          <div>
            <label className="mb-2 block text-sm font-bold text-dblue">
              Display name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="h-12 w-full rounded-2xl border border-gray-200 bg-white px-4 text-gray-900 placeholder:text-gray-400 focus:border-pgreen focus:ring-pgreen/20"
              placeholder="Enter your name"
            />
          </div>

          {/* Email (readonly) */}
          <div>
            <label className="mb-2 block text-sm font-bold text-dblue">
              Email
            </label>
            <input
              type="email"
              value={user.email}
              disabled
              className="h-12 w-full rounded-2xl border border-gray-200 bg-gray-50 px-4 text-gray-500 cursor-not-allowed"
            />
            <p className="mt-1 text-xs text-gray-500">Email cannot be changed</p>
          </div>

          {/* Bio */}
          <div>
            <label className="mb-2 block text-sm font-bold text-dblue">
              About
            </label>
            <textarea
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              rows={4}
              className="min-h-32 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-gray-900 placeholder:text-gray-400 focus:border-pgreen focus:ring-pgreen/20 resize-none"
              placeholder="Write a few lines about yourself..."
            />
          </div>

          {/* Location */}
          <div>
            <label className="mb-2 block text-sm font-bold text-dblue">
              Location
            </label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              className="h-12 w-full rounded-2xl border border-gray-200 bg-white px-4 text-gray-900 placeholder:text-gray-400 focus:border-pgreen focus:ring-pgreen/20"
              placeholder="City, Country"
            />
          </div>
        </div>
      </section>

      {/* Contact Information Section */}
      <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-soft">
        <h2 className="font-display text-2xl font-bold text-dblue mb-2">
          Contact information
        </h2>
        <p className="text-sm text-gray-500 mb-6">
          Details the community can use to reach you.
        </p>

        <div className="space-y-6">
          {/* Website */}
          <div>
            <label className="mb-2 block text-sm font-bold text-dblue">
              Website
            </label>
            <input
              type="url"
              value={formData.website}
              onChange={(e) => setFormData({ ...formData, website: e.target.value })}
              className="h-12 w-full rounded-2xl border border-gray-200 bg-white px-4 text-gray-900 placeholder:text-gray-400 focus:border-pgreen focus:ring-pgreen/20"
              placeholder="https://example.com"
            />
          </div>

          {/* Phone */}
          <div>
            <label className="mb-2 block text-sm font-bold text-dblue">
              Phone number
            </label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="h-12 w-full rounded-2xl border border-gray-200 bg-white px-4 text-gray-900 placeholder:text-gray-400 focus:border-pgreen focus:ring-pgreen/20"
              placeholder="0912345678"
            />
            <p className="mt-1 text-xs text-gray-500">Your contact phone number</p>
          </div>

          {/* Shipping Address */}
          <div>
            <label className="mb-2 block text-sm font-bold text-dblue">
              Shipping address
            </label>
            <AddressBook mode="manage" />
            <p className="mt-2 text-xs text-gray-500">Up to 5 addresses. Choose province/city, ward/commune, and house number and street name. One address is the default for delivery.</p>
          </div>
        </div>
      </section>

      {/* Social Links Section */}
      <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-soft">
        <h2 className="font-display text-2xl font-bold text-dblue mb-2">
          Social links
        </h2>
        <p className="text-sm text-gray-500 mb-6">
          Connect your social accounts so the community can find you.
        </p>

        <SocialLinksEditor
          value={formData.socialLinks}
          onChange={(links) => setFormData({ ...formData, socialLinks: links })}
        />
      </section>

      {/* Privacy and notification settings */}
      <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-soft">
        <div className="mb-6 flex items-start gap-3">
          <LockKeyhole className="mt-1 text-pgreen" size={22} />
          <div>
            <h2 className="font-display text-2xl font-bold text-dblue">Privacy</h2>
            <p className="mt-1 text-sm text-gray-500">Account name and user code are always shown so the profile can be recognized. Only relevant details can be shown or hidden.</p>
          </div>
        </div>
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-4 rounded-2xl bg-gray-50 p-4">
            <div><p className="font-bold text-gray-900">Account name and user code</p><p className="mt-1 text-xs text-gray-500">Must be public so others can recognize you and find the right account.</p></div>
            <span className="shrink-0 rounded-full bg-gray-200 px-3 py-1 text-xs font-bold text-gray-600">Always shown</span>
          </div>
          <PrivacyToggle label="Email" description={isCreator ? "Creators need a public email so the community and partners can get in touch." : "If you hide your email, other people cannot find you by email."} value={privacySettings.email} disabled={isCreator} onChange={(value) => setFormData((current) => ({ ...current, privacySettings: { ...privacySettings, email: value } }))} />
          <PrivacyToggle label="Phone number" description={isCreator ? "Creators need a public phone number for contact and verification." : "Backers can hide their phone number from the public profile."} value={privacySettings.phone} disabled={isCreator} onChange={(value) => setFormData((current) => ({ ...current, privacySettings: { ...privacySettings, phone: value } }))} />
          <PrivacyToggle label="Location" description="Allow the area where you live to be shown." value={privacySettings.location} onChange={(value) => setFormData((current) => ({ ...current, privacySettings: { ...privacySettings, location: value } }))} />
          <PrivacyToggle label="About" description="Allow the intro to show on your profile." value={privacySettings.bio} onChange={(value) => setFormData((current) => ({ ...current, privacySettings: { ...privacySettings, bio: value } }))} />
          <PrivacyToggle label="Website" description="Allow the linked website to show on your profile." value={privacySettings.website} onChange={(value) => setFormData((current) => ({ ...current, privacySettings: { ...privacySettings, website: value } }))} />
          <PrivacyToggle label="Social links" description="Let the community see linked social accounts." value={privacySettings.socialLinks} onChange={(value) => setFormData((current) => ({ ...current, privacySettings: { ...privacySettings, socialLinks: value } }))} />
        </div>
      </section>

      <section className="rounded-3xl border border-gray-100 bg-white p-6 shadow-soft">
        <div className="mb-6 flex items-start gap-3"><Bell className="mt-1 text-pgreen" size={22} /><div><h2 className="font-display text-2xl font-bold text-dblue">Personal notifications</h2><p className="mt-1 text-sm text-gray-500">Choose the notification groups you want to receive.</p></div></div>
        <div className="space-y-3">
          <PrivacyToggle label="Payment and contribution" description="Payment successful, and the contribution was received." value={notificationSettings.paymentSuccess && notificationSettings.pledgeReceived} onChange={(value) => setFormData((current) => ({ ...current, notificationSettings: { ...notificationSettings, paymentSuccess: value, pledgeReceived: value } }))} />
          <PrivacyToggle label="Approve campaigns and posts" description="The result when Admin approves or rejects your content." value={notificationSettings.campaignReview && notificationSettings.blogReview} onChange={(value) => setFormData((current) => ({ ...current, notificationSettings: { ...notificationSettings, campaignReview: value, blogReview: value } }))} />
          <PrivacyToggle label="Campaign followers" description="When someone follows your campaign." value={notificationSettings.campaignFollowed} onChange={(value) => setFormData((current) => ({ ...current, notificationSettings: { ...notificationSettings, campaignFollowed: value } }))} />
          <PrivacyToggle label="Comments and replies" description="When a post gets a new comment or someone replies to you." value={notificationSettings.comments} onChange={(value) => setFormData((current) => ({ ...current, notificationSettings: { ...notificationSettings, comments: value } }))} />
          <PrivacyToggle label="System notifications" description="Important operational information for the platform." value={notificationSettings.system} onChange={(value) => setFormData((current) => ({ ...current, notificationSettings: { ...notificationSettings, system: value } }))} />
        </div>
      </section>

      {/* Actions */}
      <div className="flex gap-4 pt-4">
        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl gradient-green px-6 py-3 font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg hover:shadow-green-200 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Save size={20} />
          {isLoading ? "Saving..." : "Save changes"}
        </button>
        <Link
          href={`/profile/${user.id}`}
          className="inline-flex items-center justify-center rounded-2xl border border-gray-200 bg-white px-6 py-3 font-bold text-dblue transition hover:border-pgreen/30 hover:text-pgreen"
        >
          <X size={20} />
          Cancel
        </Link>
      </div>
    </form>
  );
}
