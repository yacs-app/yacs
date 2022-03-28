type Optional<T, K extends keyof T> = Partial<T> & Omit<T, K>;
type AtLeast<T, K extends keyof T> = Partial<T> & Pick<T, K>;
