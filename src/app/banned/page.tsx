import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Ban, Mail } from "lucide-react";
import Link from "next/link";

export default async function BannedPage() {
    const session = await auth();

    // If the account is not banned, redirect home
    if (!session?.user || (session.user as any).status !== "BANNED") {
        redirect("/");
    }

    return (
        <div className="min-h-screen bg-slate-50/50 flex items-center justify-center px-6">
            <div className="max-w-md w-full">
                <div className="bg-white rounded-6xl border border-gray-100 shadow-lg p-12 text-center">
                    {/* Icon */}
                    <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
                        <Ban size={40} className="text-red-600" />
                    </div>

                    {/* Title */}
                    <h1 className="text-3xl font-black text-gray-900 mb-4">
                        Account temporarily locked
                    </h1>

                    {/* Message */}
                    <p className="text-gray-600 mb-8">
                        Your account has been temporarily locked for violating the terms of use.
                        Please contact support for details.
                    </p>

                    {/* Contact Button */}
                    <Link
                        href="mailto:support@crowdfunding.vn"
                        className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition"
                    >
                        <Mail size={20} />
                        Contact support
                    </Link>

                    {/* User Info */}
                    <div className="mt-8 pt-8 border-t border-gray-100">
                        <div className="text-sm text-gray-500">
                            <div>Email: {session.user.email}</div>
                            <div>Name: {session.user.name}</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
