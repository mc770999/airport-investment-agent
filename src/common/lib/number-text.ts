export const decimal = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 1 });
export const count = (value: number) => Math.round(value).toLocaleString('en-US');
export const percent = (value: number) => `${decimal(value)}%`;
export const change = (value: number) => `${value > 0 ? '+' : ''}${percent(value)}`;
export const roughCount = (value: number) => Math.round(value).toLocaleString('en-US', { maximumSignificantDigits: 2 });
