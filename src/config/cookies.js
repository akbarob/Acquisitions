export const COOKIE_OPTIONS = {
    getoptions: () => {
        const isProduction = process.env.NODE_ENV === 'production';
        return {
            httpOnly: true,
            secure: isProduction,
            sameSite: isProduction ? 'strict' : 'lax',
            maxAge: 24 * 60 * 60 * 1000, // 1 day in milliseconds
        };
    },
    set: (res, name, value) => {
        const options = COOKIE_OPTIONS.getoptions();
        res.cookie(name, value, options);
    },
    clear: (res, name) => {
        res.clearCookie(name, COOKIE_OPTIONS.getoptions());
    },
    get: (req, name) => {
        return req.cookies[name];
    },
};
