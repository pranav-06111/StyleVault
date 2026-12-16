export function AnnouncementBar({ text = 'YOUR WARDROBE. YOUR RULES.' }) {
  return (
    <div className="bg-dark-surface text-white w-full py-gutter-sm px-gutter-md text-center">
      <p className="font-label text-label-sm uppercase tracking-widest text-white">
        {text}
      </p>
    </div>
  );
}
