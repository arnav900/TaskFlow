export const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
    const fetchOptions = {
        ...options,
        credentials: "include" as RequestCredentials,
    }

    let response = await fetch(url, fetchOptions);

    if(response.status===401){
        try{
            let refreshResponse = await fetch("http://localhost:5000/api/auth/refresh",{
                method: "POST",
                credentials: "include",
            });

            if(refreshResponse.ok){
                console.log("Token refreshed successfully! Retrying original request...");
                response = await fetch(url, fetchOptions);
            }else {
                throw new Error("Session expired. Please log in again.");
            } 
        }catch (error) {
            throw new Error("Session expired. Please log in again.");
        }

    }
    return response;
};