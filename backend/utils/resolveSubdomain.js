const resolveSubdomain = (hostname) => {
    if (!hostname) return null;

    const cleanHost = hostname.split(':')[0].trim().toLowerCase();
    const parts = cleanHost.split('.');

    if (parts.length < 2) return null;
    if (parts.length === 2 && parts[1] !== 'localhost') return null;
    if (parts[0] === 'www' || parts[0] === 'localhost') return null;

    return parts[0];
};

module.exports = resolveSubdomain;