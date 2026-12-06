<script lang="ts">
	import * as NavigationMenu from '$lib/components/ui/navigation-menu/index.js';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu/index.js';
	import Button from '$lib/components/ui/button/button.svelte';
	import { authStore } from '$lib/stores/auth.store';
	import { Menu, ShieldAlert } from 'lucide-svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import ThemeSwitcher from '$lib/components/custom/ThemeSwitcher.svelte';
	import { t } from '$lib/translations';
	import Badge from '$lib/components/ui/badge/badge.svelte';
	import { format } from 'date-fns';
	let { data, children } = $props();

	interface NavItem {
		href?: string;
		label: string;
		show?: boolean;
		subMenu?: {
			href: string;
			label: string;
			show?: boolean;
		}[];
	}

	/**
	 * One list for both editions. Enterprise pages used to be spliced in only when
	 * `data.enterpriseMode` was set, which left an open-source user with no way to find them; they
	 * are now always listed, and the page itself explains the edition difference through
	 * EnterpriseFeatureNotice.
	 */
	const caps = $derived(data.caps);
	const ent = $derived(!!data.enterpriseMode);

	const allNavItems: NavItem[] = $derived([
		{ href: '/dashboard', label: $t('app.layout.dashboard'), show: caps.dashboard },
		{
			label: $t('app.archive.title'),
			subMenu: [
				{ href: '/dashboard/ingestions', label: $t('app.layout.ingestions'), show: caps.ingestion },
				{
					href: '/dashboard/archived-emails',
					label: $t('app.layout.archived_emails'),
					show: caps.archive,
				},
				{
					href: '/dashboard/ingestions/journaling',
					label: $t('app.journaling.title'),
					show: ent && caps.ingestion,
				},
			],
		},

		{ href: '/dashboard/search', label: $t('app.layout.search'), show: caps.search },
		{
			label: $t('app.layout.compliance'),
			subMenu: [
				{ href: '/dashboard/compliance/audit-log', label: $t('app.audit_log.title'), show: ent && caps.superAdmin },
				{
					href: '/dashboard/compliance/retention-policies',
					label: $t('app.retention_policies.title'),
					show: ent && caps.superAdmin,
				},
				{
					href: '/dashboard/compliance/retention-labels',
					label: $t('app.retention_labels.title'),
					show: ent && caps.superAdmin,
				},
				{
					href: '/dashboard/compliance/legal-holds',
					label: $t('app.legal_holds.title'),
					show: ent && caps.superAdmin,
				},
			],
		},
		{
			label: $t('app.layout.admin'),
			subMenu: [
				{
					href: '/dashboard/admin/jobs',
					label: $t('app.jobs.jobs'),
					show: caps.superAdmin,
				},
				{
					href: '/dashboard/admin/index',
					label: $t('app.layout.index_admin'),
					show: caps.superAdmin,
				},
				{
					href: '/dashboard/settings/users',
					label: $t('app.layout.users'),
					show: caps.users,
				},
				{
					href: '/dashboard/settings/roles',
					label: $t('app.layout.roles'),
					show: caps.roles,
				},
				{ href: '/dashboard/admin/security', label: $t('app.layout.security_policy'), show: ent && caps.superAdmin },
				{ href: '/dashboard/admin/sso', label: $t('app.layout.sso'), show: ent && caps.superAdmin },
				{ href: '/dashboard/admin/seats', label: $t('app.layout.seats'), show: caps.superAdmin },
				{ href: '/dashboard/admin/license', label: $t('app.layout.license_status'), show: ent && caps.superAdmin },
			],
		},
		{
			label: $t('app.layout.settings'),
			subMenu: [
				{
					href: '/dashboard/settings/system',
					label: $t('app.layout.system'),
					show: caps.settings,
				},
				{
					href: '/dashboard/settings/api-keys',
					label: $t('app.layout.api_keys'),
					show: caps.superAdmin,
				},
				{
					href: '/dashboard/settings/account',
					label: $t('app.layout.account'),
					show: true,
				},
			],
		},
	]);

	// Only what this user can use: sub-menus keep their visible entries, and a menu with none left
	// disappears. The backend still refuses anything hidden here, so this is presentation only.
	const navItems: NavItem[] = $derived(
		allNavItems
			.map((item) =>
				item.subMenu ? { ...item, subMenu: item.subMenu.filter((sub) => sub.show) } : item
			)
			.filter((item) => (item.subMenu ? item.subMenu.length > 0 : item.show))
	);

	function handleLogout() {
		authStore.logout();
		goto('/signin');
	}
</script>

<header class="bg-background sticky top-0 z-40 border-b px-4 md:px-0">
	<div class="container mx-auto flex h-16 flex-row items-center justify-between">
		<a href="/dashboard" class="flex flex-row items-center gap-3 font-bold">
			<img src="/logos/watson-watson-light.svg" alt="Watson Watson" class="h-9 w-auto dark:hidden" />
			<img src="/logos/watson-watson-dark.svg" alt="Watson Watson" class="hidden h-9 w-auto dark:block" />
			<span class="text-muted-foreground hidden text-sm font-normal sm:inline-block">Email Archive</span>
			{#if data.enterpriseMode}
				<Badge class="px-1 py-0.5 text-[8px] font-bold">Enterprise</Badge>
			{/if}
		</a>

		<!-- Desktop Navigation -->
		<div class="hidden lg:flex">
			<NavigationMenu.Root viewport={false}>
				<NavigationMenu.List class="flex items-center space-x-4">
					{#each navItems as item}
						{#if item.subMenu && item.subMenu.length > 0}
							<NavigationMenu.Item
								class={item.subMenu.some((sub) =>
									page.url.pathname.startsWith(
										sub.href.substring(0, sub.href.lastIndexOf('/'))
									)
								)
									? 'bg-accent rounded-md'
									: ''}
							>
								<NavigationMenu.Trigger class="cursor-pointer font-normal">
									{item.label}
								</NavigationMenu.Trigger>
								<NavigationMenu.Content>
									<ul class="grid w-fit min-w-40 gap-1 p-1">
										{#each item.subMenu as subItem}
											<li>
												<NavigationMenu.Link href={subItem.href}>
													{subItem.label}
												</NavigationMenu.Link>
											</li>
										{/each}
									</ul>
								</NavigationMenu.Content>
							</NavigationMenu.Item>
						{:else if item.href}
							<NavigationMenu.Item
								class={page.url.pathname === item.href
									? 'bg-accent rounded-md'
									: ''}
							>
								<NavigationMenu.Link href={item.href}>
									{item.label}
								</NavigationMenu.Link>
							</NavigationMenu.Item>
						{/if}
					{/each}
				</NavigationMenu.List>
			</NavigationMenu.Root>
		</div>

		<div class="flex items-center gap-4">
			<!-- Mobile Navigation -->
			<div class="lg:hidden">
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>
						{#snippet child({ props })}
							<Button {...props} variant="ghost" size="icon">
								<Menu class="h-6 w-6" />
							</Button>
						{/snippet}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content class="w-56" align="end">
						{#each navItems as item}
							{#if item.subMenu && item.subMenu.length > 0}
								<DropdownMenu.Sub>
									<DropdownMenu.SubTrigger>{item.label}</DropdownMenu.SubTrigger>
									<DropdownMenu.SubContent>
										{#each item.subMenu as subItem}
											<a href={subItem.href}>
												<DropdownMenu.Item
													>{subItem.label}</DropdownMenu.Item
												>
											</a>
										{/each}
									</DropdownMenu.SubContent>
								</DropdownMenu.Sub>
							{:else if item.href}
								<a href={item.href}>
									<DropdownMenu.Item>{item.label}</DropdownMenu.Item>
								</a>
							{/if}
						{/each}
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			</div>
			<ThemeSwitcher />
			<Button onclick={handleLogout} variant="outline">{$t('app.layout.logout')}</Button>
		</div>
	</div>
</header>

<main class="container mx-auto my-10 px-4 md:px-0">
	<!-- Global 2FA grace period warning banner (enterprise only, shown when unenrolled + enforcement active) -->
	{#if data.mfaGraceDeadline}
		{@const deadline = new Date(data.mfaGraceDeadline)}
		{@const isOverdue = deadline < new Date()}
		<div
			class={[
				'my-4 rounded-md px-4 py-3',
				isOverdue
					? 'border-destructive/50 bg-destructive/10 text-destructive'
					: 'border-yellow-400 bg-yellow-50 text-yellow-800 dark:bg-yellow-950 dark:text-yellow-200',
			].join(' ')}
		>
			<div class="container mx-auto flex items-center gap-2 text-sm">
				<ShieldAlert class="h-4 w-4 shrink-0" />
				<span>
					{#if isOverdue}
						{$t('app.security.grace_expired_warning')}
					{:else}
						{$t('app.security.grace_deadline_warning', {
							date: format(deadline, 'PPP'),
						} as never)}
					{/if}
				</span>
				<a
					href="/dashboard/settings/account"
					class="ml-auto shrink-0 font-medium underline"
				>
					{$t('app.security.setup_2fa')} →
				</a>
			</div>
		</div>
	{/if}
	{@render children()}
</main>
