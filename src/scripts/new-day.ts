/**
 * 東京の今日の日付で run を呼ぶ。開いたままのページに日をまたいで戻ってきたときも、もう一度呼ぶ。
 */
import { tokyoDate } from '../lib/dates';

export function onEachDay(run: (today: string) => void) {
  let last = tokyoDate(new Date());
  run(last);
  const check = () => {
    const today = tokyoDate(new Date());
    if (document.hidden || today === last) return;
    last = today;
    run(today);
  };
  document.addEventListener('visibilitychange', check);
  window.addEventListener('pageshow', check);
}
