module.exports = {
  content: ['./index.html', './src/**/*.jsx'],
  theme: {
    extend: {
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'serif'],
        sans: ['"Plus Jakarta Sans Variable"', 'sans-serif'],
      },
      colors: {
        brand: {
          gold: '#C5A880',
          'gold-dark': '#A3845C',
          cream: '#FAF7F2',
          charcoal: '#1F1E1D',
          muted: '#736B63',
        }
      }
    }
  }
};
