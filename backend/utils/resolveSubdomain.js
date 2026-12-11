const resolveSubdomain = (hostname) => {
    if (!hostname) return null;
    const parts = hostname.split('.');
    if (parts.length >= 2) {
        return parts[0].toLowerCase();
    }
    return null;
};

module.exports = resolveSubdomain;