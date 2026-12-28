import { APP_NAME } from '@/common/data/site-constants';

export function HeroBrand() {
  return <h1 className="absolute top-6 text-sm font-semibold tracking-[0.3em] uppercase">{APP_NAME}</h1>;
}
