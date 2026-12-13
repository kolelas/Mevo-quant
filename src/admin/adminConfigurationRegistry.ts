/**
 * Source-controlled inventory of settings that the future MEVO admin backends
 * must expose. This catalog describes configuration; it does not activate
 * authentication, billing, entitlement enforcement, or live execution.
 */

export type AdminScope = 'global' | 'website' | 'accounts' | 'sales' | 'terminal';
export type AdminArea =
  | 'platform'
  | 'branding'
  | 'catalogue'
  | 'accounts'
  | 'roles'
  | 'entitlements'
  | 'sales'
  | 'resources'
  | 'research-data'
  | 'appearance'
  | 'notifications'
  | 'integrations'
  | 'monitoring'
  | 'audit';
export type AdminValueType = 'boolean' | 'string' | 'number' | 'select' | 'json';
export type AdminRole =
  | 'system-admin'
  | 'website-admin'
  | 'accounts-admin'
  | 'sales-admin'
  | 'finance-admin'
  | 'product-admin'
  | 'support-admin'
  | 'read-only-admin';

export interface AdminConfigurationDefinition {
  id: string;
  scope: AdminScope;
  product: string;
  area: AdminArea;
  key: string;
  label: string;
  description: string;
  valueType: AdminValueType;
  defaultValue: boolean | string | number | Record<string, unknown>;
  allowedRoles: readonly AdminRole[];
  editable: boolean;
  requiresConfirmation: boolean;
  auditRequired: boolean;
  sensitive: boolean;
  activationRequiresSystemAdmin: boolean;
}

const SYSTEM: readonly AdminRole[] = ['system-admin'];
const WEBSITE: readonly AdminRole[] = ['system-admin', 'website-admin'];
const ACCOUNTS: readonly AdminRole[] = ['system-admin', 'accounts-admin'];
const SALES: readonly AdminRole[] = ['system-admin', 'sales-admin'];
const FINANCE: readonly AdminRole[] = ['system-admin', 'finance-admin'];
const PRODUCT: readonly AdminRole[] = ['system-admin', 'product-admin'];

export const ADMIN_CONFIGURATION_REGISTER: readonly AdminConfigurationDefinition[] = [
  { id: 'global.platform.maintenance-mode', scope: 'global', product: 'platform', area: 'platform', key: 'maintenanceMode', label: 'Maintenance mode', description: 'Show a planned maintenance state across the platform.', valueType: 'boolean', defaultValue: false, allowedRoles: SYSTEM, editable: true, requiresConfirmation: true, auditRequired: true, sensitive: false, activationRequiresSystemAdmin: true },
  { id: 'website.branding.site-name', scope: 'website', product: 'website', area: 'branding', key: 'siteName', label: 'Website name', description: 'Public platform name and browser title identity.', valueType: 'string', defaultValue: 'MEVO', allowedRoles: WEBSITE, editable: true, requiresConfirmation: false, auditRequired: true, sensitive: false, activationRequiresSystemAdmin: false },
  { id: 'website.branding.theme', scope: 'website', product: 'website', area: 'appearance', key: 'theme', label: 'Website theme', description: 'Default website theme and visual tokens.', valueType: 'select', defaultValue: 'mevo-default', allowedRoles: WEBSITE, editable: true, requiresConfirmation: false, auditRequired: true, sensitive: false, activationRequiresSystemAdmin: false },
  { id: 'website.catalogue.products', scope: 'website', product: 'website', area: 'catalogue', key: 'productVisibility', label: 'Product visibility', description: 'Control whether catalogue products are listed publicly during development.', valueType: 'json', defaultValue: {}, allowedRoles: WEBSITE, editable: true, requiresConfirmation: false, auditRequired: true, sensitive: false, activationRequiresSystemAdmin: false },
  { id: 'accounts.registration.enabled', scope: 'accounts', product: 'identity', area: 'accounts', key: 'registrationEnabled', label: 'Account registration', description: 'Future account-registration availability setting; remains informational until explicitly activated.', valueType: 'boolean', defaultValue: false, allowedRoles: ACCOUNTS, editable: false, requiresConfirmation: true, auditRequired: true, sensitive: false, activationRequiresSystemAdmin: true },
  { id: 'accounts.roles.delegation', scope: 'accounts', product: 'identity', area: 'roles', key: 'subAdminDelegationEnabled', label: 'Sub-admin delegation', description: 'Permit the System Administrator to delegate scoped administrative roles.', valueType: 'boolean', defaultValue: false, allowedRoles: SYSTEM, editable: false, requiresConfirmation: true, auditRequired: true, sensitive: false, activationRequiresSystemAdmin: true },
  { id: 'accounts.entitlements.enforcement', scope: 'accounts', product: 'identity', area: 'entitlements', key: 'enforcementEnabled', label: 'Entitlement enforcement', description: 'Future paid-module access enforcement. Must remain off during the build.', valueType: 'boolean', defaultValue: false, allowedRoles: SYSTEM, editable: false, requiresConfirmation: true, auditRequired: true, sensitive: false, activationRequiresSystemAdmin: true },
  { id: 'sales.orders.workflow', scope: 'sales', product: 'sales', area: 'sales', key: 'orderWorkflow', label: 'Order workflow', description: 'Administrative settings for order statuses and internal handling.', valueType: 'json', defaultValue: {}, allowedRoles: SALES, editable: true, requiresConfirmation: false, auditRequired: true, sensitive: false, activationRequiresSystemAdmin: false },
  { id: 'finance.billing.provider', scope: 'global', product: 'billing', area: 'integrations', key: 'paymentProvider', label: 'Payment provider', description: 'Future payment-provider configuration; no payment processing is enabled by this setting.', valueType: 'select', defaultValue: 'disabled', allowedRoles: FINANCE, editable: false, requiresConfirmation: true, auditRequired: true, sensitive: true, activationRequiresSystemAdmin: true },
  { id: 'strategy-lab.resources.project-limits', scope: 'terminal', product: 'strategy-lab', area: 'resources', key: 'projectLimits', label: 'Project resource limits', description: 'Future per-account project and storage quotas for Strategy Lab.', valueType: 'json', defaultValue: {}, allowedRoles: PRODUCT, editable: true, requiresConfirmation: false, auditRequired: true, sensitive: false, activationRequiresSystemAdmin: false },
  { id: 'quant-lab.research-data.sources', scope: 'terminal', product: 'quant-lab', area: 'research-data', key: 'dataSources', label: 'Research data sources', description: 'Allowlisted historical and simulated research data source configuration.', valueType: 'json', defaultValue: { mode: 'simulated-or-historical', sources: [] }, allowedRoles: PRODUCT, editable: true, requiresConfirmation: true, auditRequired: true, sensitive: false, activationRequiresSystemAdmin: false },
  { id: 'charting.features.modules', scope: 'terminal', product: 'charting', area: 'catalogue', key: 'featureModules', label: 'Charting feature modules', description: 'Enable or hide charting interface modules without affecting account access.', valueType: 'json', defaultValue: {}, allowedRoles: PRODUCT, editable: true, requiresConfirmation: false, auditRequired: true, sensitive: false, activationRequiresSystemAdmin: false },
  { id: 'terminals.appearance.branding', scope: 'terminal', product: 'all-terminals', area: 'appearance', key: 'branding', label: 'Terminal appearance', description: 'Terminal-specific theme, logo, colour and layout configuration.', valueType: 'json', defaultValue: {}, allowedRoles: PRODUCT, editable: true, requiresConfirmation: false, auditRequired: true, sensitive: false, activationRequiresSystemAdmin: false },
  { id: 'global.notifications.channels', scope: 'global', product: 'platform', area: 'notifications', key: 'channels', label: 'Notification channels', description: 'Platform email and in-app notification configuration.', valueType: 'json', defaultValue: { email: false, inApp: true }, allowedRoles: SYSTEM, editable: true, requiresConfirmation: false, auditRequired: true, sensitive: false, activationRequiresSystemAdmin: false },
  { id: 'global.integrations.credentials', scope: 'global', product: 'platform', area: 'integrations', key: 'credentials', label: 'Integration credentials', description: 'References to securely stored integration secrets; secret values must never be displayed in admin screens.', valueType: 'json', defaultValue: {}, allowedRoles: SYSTEM, editable: false, requiresConfirmation: true, auditRequired: true, sensitive: true, activationRequiresSystemAdmin: true },
  { id: 'global.monitoring.health', scope: 'global', product: 'platform', area: 'monitoring', key: 'healthMonitoring', label: 'System health monitoring', description: 'Monitoring thresholds, service status and operational alerts.', valueType: 'json', defaultValue: {}, allowedRoles: SYSTEM, editable: true, requiresConfirmation: false, auditRequired: true, sensitive: false, activationRequiresSystemAdmin: false },
  { id: 'global.audit.retention', scope: 'global', product: 'platform', area: 'audit', key: 'retentionDays', label: 'Audit log retention', description: 'Retention policy for administrative change history.', valueType: 'number', defaultValue: 365, allowedRoles: SYSTEM, editable: true, requiresConfirmation: true, auditRequired: true, sensitive: false, activationRequiresSystemAdmin: true },
];

export function getAdminConfiguration(id: string): AdminConfigurationDefinition | undefined {
  return ADMIN_CONFIGURATION_REGISTER.find((item) => item.id === id);
}

export function listAdminConfigurations(filters: {
  scope?: AdminScope;
  product?: string;
  area?: AdminArea;
} = {}): AdminConfigurationDefinition[] {
  return ADMIN_CONFIGURATION_REGISTER.filter((item) =>
    (!filters.scope || item.scope === filters.scope)
    && (!filters.product || item.product === filters.product)
    && (!filters.area || item.area === filters.area)
  );
}

export function validateAdminConfigurationRegister(): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const item of ADMIN_CONFIGURATION_REGISTER) {
    if (!item.id.trim() || ids.has(item.id)) errors.push('Configuration IDs must be non-empty and unique.');
    ids.add(item.id);
    if (!item.key.trim() || !item.product.trim() || !item.label.trim()) errors.push(`Configuration ${item.id} is missing required metadata.`);
    if (item.sensitive && item.editable) errors.push(`Sensitive configuration ${item.id} cannot be directly editable.`);
    if (item.activationRequiresSystemAdmin && !item.allowedRoles.includes('system-admin')) errors.push(`Configuration ${item.id} requires System Administrator authority.`);
    if (!item.auditRequired) errors.push(`Configuration ${item.id} must require an audit record.`);
  }
  return errors;
}
