export type Role = 'admin' | 'staff' | 'partner' | 'aggregator' | 'student';
export type StaffLevel = 'intern' | 'associate' | 'manager';

export type User = {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    two_factor_enabled?: boolean;
    role: Role;
    staff_level: StaffLevel | null;
    branch_id: number | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
};

export type Branch = {
    id: number;
    name: string;
    code: string;
    status: 'active' | 'archived' | 'closed';
};

/** Flat {permissionKey: boolean} map, mirrors the old app's DEFAULT_PERMISSIONS[role] shape. */
export type Permissions = Record<string, boolean>;

export type Auth = {
    user: User;
    role: Role;
    staffLevel: StaffLevel | null;
    branch: Branch | null;
    permissions: Permissions;
};

/* @chisel-passkeys */
export type Passkey = {
    id: number;
    name: string;
    authenticator: string | null;
    created_at_diff: string;
    last_used_at_diff: string | null;
};
/* @end-chisel-passkeys */

export type TwoFactorSetupData = {
    svg: string;
    url: string;
};

export type TwoFactorSecretKey = {
    secretKey: string;
};
