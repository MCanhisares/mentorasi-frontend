// Debug utility for localStorage issues
export const debugLocalStorage = () => {
  try {
    console.log('=== LocalStorage Debug ===');
    console.log('token:', localStorage.getItem('token'));
    console.log('user:', localStorage.getItem('user'));
    
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        const parsed = JSON.parse(userStr);
        console.log('Parsed user:', parsed);
      } catch (e) {
        console.error('Failed to parse user:', e);
      }
    }
  } catch (error) {
    console.error('LocalStorage error:', error);
  }
};

export const clearAuthStorage = () => {
  try {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    console.log('Auth storage cleared');
  } catch (error) {
    console.error('Error clearing storage:', error);
  }
};