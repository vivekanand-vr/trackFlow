const VARIANTS = {
  primary: 'bg-zinc-900 text-white shadow-sm hover:bg-zinc-700 disabled:bg-zinc-300',
  secondary: 'bg-white text-zinc-900 border border-zinc-300 shadow-sm hover:bg-zinc-50 disabled:text-zinc-400 disabled:hover:bg-white',
  ghost: 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 disabled:text-zinc-300',
  danger: 'bg-red-600 text-white shadow-sm hover:bg-red-500',
};

const SIZES = {
  xs: 'h-7 px-2 text-xs gap-1',
  sm: 'h-8 px-3 text-sm gap-1.5',
  md: 'h-9 px-3.5 text-sm gap-2',
  icon: 'h-8 w-8',
};

// Shared button. Pass `as="a"` (with href) to render a link that looks like a button.
const Button = ({ as: Component = 'button', variant = 'secondary', size = 'md', className = '', children, ...props }) => (
  <Component
    {...(Component === 'button' ? { type: 'button' } : {})}
    {...props}
    className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-lg font-medium transition-colors
      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2
      disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
  >
    {children}
  </Component>
);

export default Button;
