"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { MessageSquare, Send, User, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { formatFullDateTime } from "@/lib/utils";
import { ImageUpload } from "@/components/shared/ImageUpload";
import { Button } from "@/components/ui/button";

interface CommentSectionProps {
  campaignId: string;
  slug: string;
}

export default function CommentSection({ campaignId, slug }: CommentSectionProps) {
  const { data: session } = useSession();
  const [reviews, setReviews] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    fetchReviews();
  }, [slug]);

  const fetchReviews = async () => {
    try {
      const res = await fetch(`/api/campaigns/${slug}/reviews`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setReviews(data);
    } catch (err) {
      console.error(err);
    } finally {
      setFetching(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() && !imageUrl) return;

    setLoading(true);
    try {
      const res = await fetch(`/api/campaigns/${slug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          comment: newComment,
          imageUrl,
          rating: 5
        })
      });

      const data = await res.json();
      if (res.ok) {
        setReviews([data, ...reviews]);
        setNewComment("");
        setImageUrl("");
        toast.success("Comment posted!");
      } else {
        toast.error(data.error || "Error sending comment");
      }
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-12">
      {/* Comment form */}
      {session ? (
        <div className="bg-white rounded-5xl border border-gray-100 p-8 shadow-soft">
          <h3 className="text-xl font-black text-gray-900 mb-6 flex items-center gap-2">
            <MessageSquare className="text-blue-600" size={24} />
            Share what you think
          </h3>
          <form onSubmit={handleSubmit} className="space-y-6">
            <textarea
              className="w-full min-h-[120px] p-6 bg-gray-50 border-0 rounded-4xl focus:ring-2 focus:ring-blue-600 text-gray-900 font-medium placeholder:text-gray-400 leading-relaxed"
              placeholder="What do you think of this project? Don't forget to send a word of encouragement!"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
            />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
               <ImageUpload 
                  label="Attach image (Optional)"
                  value={imageUrl}
                  onChange={setImageUrl}
               />
               <div className="flex justify-end">
                  <Button 
                    type="submit" 
                    disabled={loading || (!newComment.trim() && !imageUrl)}
                    className="h-16 px-10 bg-gray-900 text-white font-black rounded-2xl hover:bg-blue-600 transition flex items-center gap-2 shadow-lg active:scale-95"
                  >
                    <Send size={20} />
                    Post comment
                  </Button>
               </div>
            </div>
          </form>
        </div>
      ) : (
        <div className="p-8 bg-gray-50 border border-dashed border-gray-200 rounded-5xl text-center">
           <p className="text-gray-500 font-black uppercase tracking-widest text-xs mb-4">Please log in to join the discussion</p>
           <Button variant="outline" className="rounded-full px-8 font-black" onClick={() => window.location.href='/auth/login'}>Log in now</Button>
        </div>
      )}

      {/* Comments */}
      <div className="space-y-8">
        <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest border-b pb-4">
          All discussions ({reviews.length})
        </h3>
        
        {fetching ? (
          <div className="py-12 text-center text-gray-400 font-bold animate-pulse uppercase tracking-widest text-xs">Loading data...</div>
        ) : reviews.length > 0 ? (
          <div className="space-y-10">
            {reviews.map((review) => (
              <div key={review.id} className="flex gap-6 group animate-fade-in-up">
                <div className="flex-shrink-0">
                   <div className="w-14 h-14 bg-blue-50 border border-blue-100 rounded-2xl flex items-center justify-center text-blue-600 font-black text-lg">
                      {review.user?.name?.slice(0,1) || <User />}
                   </div>
                </div>
                <div className="flex-grow space-y-4 pt-1">
                   <div className="flex flex-col">
                      <span className="text-sm font-black text-gray-900 uppercase tracking-tight">{review.user?.name || "User"}</span>
                      <span className="text-[0.625rem] text-gray-400 font-bold">{formatFullDateTime(review.createdAt)}</span>
                   </div>
                   <p className="text-gray-600 font-medium leading-relaxed bg-white border border-gray-50 p-6 rounded-4xl shadow-sm">
                      {review.comment}
                   </p>
                   {review.imageUrl && (
                      <div className="relative w-full max-w-sm h-64 overflow-hidden rounded-4xl border border-gray-100 shadow-soft">
                         <img src={review.imageUrl} alt="Review attachment" className="w-full h-full object-cover" />
                      </div>
                   )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-12 text-center">
             <p className="text-gray-400 font-black text-xs uppercase tracking-widest">No comments yet. Be the first!</p>
          </div>
        )}
      </div>
    </div>
  );
}
