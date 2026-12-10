'use client';

import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

// 全站「回到顶部」：滚过一屏后出现，点击平滑回顶；移动端自动抬到底部导航上方。
export default function BackToTop() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 480);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const toTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, left: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  return (
    <button
      type="button"
      className={show ? 'back-top show' : 'back-top'}
      aria-label="回到顶部"
      aria-hidden={!show}
      tabIndex={show ? 0 : -1}
      onClick={toTop}
    >
      <ArrowUp size={18} strokeWidth={2.2} />
    </button>
  );
}
