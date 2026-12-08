export function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  
  if (!/^Bearer \S+$/.test(authHeader || "")) {
    return res.status(401).json({ error: "Access token required" });
  }

  const accessToken = authHeader.substring(7);
  req.accessToken = accessToken;
  next();
}