// module.exports = (...roles) => {
//   return (req, res, next) => {
//     if (!roles.includes(req.user.role)) {
//       return res.status(403).json("Access denied");
//     }
//     next();
//   };
// };

module.exports = (roles) => {
  return (req, res, next) => {
    
     if (!req.user) {
      return res.status(401).json({ msg: "Unauthorized - No user found" });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ msg: "Access denied" });
    }
    next();
  };
};
