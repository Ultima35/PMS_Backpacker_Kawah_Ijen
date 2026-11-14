const channelStyles = {
  TRAVELOKA: "bg-sky-50 text-sky-700 border-sky-300",
  BOOKING_COM: "bg-blue-50 text-blue-800 border-blue-300",
  TIKET_COM: "bg-yellow-50 text-yellow-800 border-yellow-300",
  WHATSAPP: "bg-emerald-50 text-emerald-800 border-emerald-300",
  WALK_IN: "bg-indigo-50 text-indigo-800 border-indigo-300",
  HOUSE_USE: "bg-purple-50 text-purple-800 border-purple-300",
};

export default function ChannelBadge({ code, name }) {
  const style = channelStyles[code] || "bg-gray-50 text-gray-700 border-gray-300";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${style}`}>
      {name || code}
    </span>
  );
}
