const { JWT_SECRET, PORT = '3000' } = process.env;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be set in backend/.env (at least 32 characters)');
}

export const config = {
  jwtSecret: JWT_SECRET,
  jwtExpiresIn: '12h', // one hospital shift
  port: Number(PORT),
};
