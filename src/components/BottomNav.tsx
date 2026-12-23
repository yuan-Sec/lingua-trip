export type TabId = 'home' | 'spirits' | 'passport' | 'settings';

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'home', label: '学习', icon: '🏠' },
  { id: 'spirits', label: '精灵', icon: '🎨' },
  { id: 'passport', label: '护照', icon: '📖' },
  { id: 'settings', label: '我的', icon: '⚙️' },
];

export default function BottomNav({ current, onChange }: { current: TabId; onChange: (value: TabId) => void }) {
  return (
    <nav aria-label="主导航" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur safe-bottom">
      <div className="mx-auto flex max-w-md items-stretch justify-around">
        {TABS.map((tab) => {
          const active = current === tab.id;
          return (
            <button key={tab.id} type="button" aria-current={active ? 'page' : undefined} onClick={() => onChange(tab.id)} className={`flex min-h-16 min-w-[72px] flex-1 flex-col items-center justify-center gap-0.5 py-2 transition-colors active:scale-95 ${active ? 'text-primary-dark' : 'text-ink/60'}`}>
              <span className={`text-xl transition-transform ${active ? 'scale-110' : ''}`} aria-hidden="true">{tab.icon}</span>
              <span className={`text-xs ${active ? 'font-bold' : 'font-medium'}`}>{tab.label}</span>
              <span className={`mt-0.5 h-1 w-1 rounded-full ${active ? 'bg-primary' : 'bg-transparent'}`} aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </nav>
  );
}
