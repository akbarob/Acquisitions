export const formatvalidationErrors = (errors) => {
    const formattedErrors = {};
    errors.forEach((error) => {
        const field = error.path[0];
        formattedErrors[field] = error.message;
    });
    return formattedErrors;
};
