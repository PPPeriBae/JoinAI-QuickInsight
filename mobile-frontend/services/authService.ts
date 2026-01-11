
interface AuthResponse {
    success: boolean;
    user?: {
        name?: string;
        staffCode: string;
        deputyNumber?: string;
    };
    error?: string;
}


export const verifyTicket = async (ticket: string): Promise<AuthResponse> => {
    console.log("sso认证校验ticket=", ticket);
    return {
        success: true,
        user: {
            name: "test",
            staffCode: ticket,
            deputyNumber: "test"
        }
    };
};