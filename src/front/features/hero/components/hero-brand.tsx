import { APP_NAME } from '@/common/data/site-constants';

export function HeroBrand() {
  return <h1 className="absolute top-5 text-xl sm:text-2xl">{APP_NAME}</h1>;
}
