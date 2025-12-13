
interface AuthResponse {
    success: boolean;
    user?: any;
    error?: string;
}

export const verifyTicket = async (ticket: string): Promise<AuthResponse> => {
    // Simulate API call
    console.log('[Auth] Verifying ticket:', ticket);

    return new Promise((resolve) => {
        setTimeout(() => {
            // For demo, accept any ticket unless it's 'invalid'
            if (ticket && ticket !== 'invalid') {
                resolve({ success: true, user: { name: 'User' } });
            } else {
                resolve({ success: false, error: 'Invalid Ticket' });
            }
        }, 1000);
    });
};
