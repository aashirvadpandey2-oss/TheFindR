// FindR Multi-Tenant Lost and Found Application
class FindRApp {
    constructor() {
        this.currentUser = null;
        this.currentTenant = null;
        this.notifications = [];
        this.pageMapping = {
            'home': 'homePage',
            'browse': 'browsePage',
            'report-lost': 'reportLostPage',
            'report-found': 'reportFoundPage',
            'my-reports': 'myReportsPage',
            'about': 'aboutPage',
            'help': 'helpPage',
            'contact': 'contactPage',
            'admin': 'adminPage',
            'tenant-management': 'tenantManagementPage',
            'feedback': 'feedbackPage'
        };
        this.init();
    }

    init() {
        this.initializeData();
        this.setupEventListeners();
        this.checkAuthStatus();
        this.populateSelects();
    }

    initializeData() {
        // Initialize with demo data if not exists
        if (!localStorage.getItem('findr_tenants')) {
            const demoData = {
                tenants: [
                    {
                        id: 'tenant_001',
                        name: 'Demo School',
                        admins: ['admin_001'],
                        users: ['user_001', 'user_002'],
                        settings: { allowRegistration: false, pointsPerFound: 10 }
                    }
                ],
                users: [
                    {
                        id: 'admin_001',
                        password: '@admin',
                        role: 'tenant_admin',
                        name: 'School Admin',
                        tenantId: 'tenant_001',
                        points: 0
                    },
                    {
                        id: 'user_001',
                        password: '@user1',
                        role: 'user',
                        name: 'Student A',
                        tenantId: 'tenant_001',
                        points: 30
                    },
                    {
                        id: 'user_002',
                        password: '@user2',
                        role: 'user',
                        name: 'Student B',
                        tenantId: 'tenant_001',
                        points: 50
                    }
                ],
                superAdmin: {
                    id: '1234',
                    password: '@123',
                    role: 'super_admin',
                    name: 'Super Admin'
                },
                reports: [],
                claims: [],
                feedback: [],
                locations: ['Library', 'Canteen', 'Classroom', 'Bus Stop', 'Playground', 'Admin Office', 'Gate', 'Labs', 'Other'],
                categories: ['ID Card', 'Books', 'Uniform', 'Phone', 'Laptop', 'Wallet', 'Stationery', 'Other']
            };

            localStorage.setItem('findr_tenants', JSON.stringify(demoData.tenants));
            localStorage.setItem('findr_users', JSON.stringify(demoData.users));
            localStorage.setItem('findr_superadmin', JSON.stringify(demoData.superAdmin));
            localStorage.setItem('findr_reports', JSON.stringify(demoData.reports));
            localStorage.setItem('findr_claims', JSON.stringify(demoData.claims));
            localStorage.setItem('findr_feedback', JSON.stringify(demoData.feedback));
            localStorage.setItem('findr_locations', JSON.stringify(demoData.locations));
            localStorage.setItem('findr_categories', JSON.stringify(demoData.categories));
        }
    }

    setupEventListeners() {
        // Sidebar functionality
        document.getElementById('sidebarToggle').addEventListener('click', () => this.toggleSidebar());
        document.getElementById('sidebarClose').addEventListener('click', () => this.closeSidebar());
        document.getElementById('sidebarOverlay').addEventListener('click', () => this.closeSidebar());

        // Navigation
        document.querySelectorAll('[data-page]').forEach(element => {
            element.addEventListener('click', (e) => {
                e.preventDefault();
                this.navigateToPage(element.dataset.page);
            });
        });

        // Authentication
        document.getElementById('loginForm').addEventListener('submit', (e) => this.handleLogin(e));
        document.getElementById('logoutBtn').addEventListener('click', () => this.handleLogout());

        // Forms
        document.getElementById('lostItemForm').addEventListener('submit', (e) => this.handleLostItemReport(e));
        document.getElementById('foundItemForm').addEventListener('submit', (e) => this.handleFoundItemReport(e));
        document.getElementById('feedbackForm').addEventListener('submit', (e) => this.handleFeedback(e));

        // Tabs
        document.querySelectorAll('.tab-button').forEach(button => {
            button.addEventListener('click', (e) => this.switchTab(e));
        });

        // Modal
        document.querySelector('.modal-close').addEventListener('click', () => this.closeModal());
        document.getElementById('itemModal').addEventListener('click', (e) => {
            if (e.target.id === 'itemModal') this.closeModal();
        });

        // Admin functions
        const addUserBtn = document.getElementById('addUserBtn');
        const addTenantBtn = document.getElementById('addTenantBtn');
        
        if (addUserBtn) {
            addUserBtn.addEventListener('click', () => this.showAddUserModal());
        }
        if (addTenantBtn) {
            addTenantBtn.addEventListener('click', () => this.showAddTenantModal());
        }

        // Filters
        const statusFilter = document.getElementById('statusFilter');
        const categoryFilter = document.getElementById('categoryFilter');
        const locationFilter = document.getElementById('locationFilter');
        
        if (statusFilter) statusFilter.addEventListener('change', () => this.filterItems());
        if (categoryFilter) categoryFilter.addEventListener('change', () => this.filterItems());
        if (locationFilter) locationFilter.addEventListener('change', () => this.filterItems());
    }

    checkAuthStatus() {
        const storedUser = localStorage.getItem('findr_current_user');
        if (storedUser) {
            this.currentUser = JSON.parse(storedUser);
            this.loadUserTenant();
            this.showMainApp();
        } else {
            this.showLoginPage();
        }
    }

    loadUserTenant() {
        if (this.currentUser.role === 'super_admin') {
            this.currentTenant = null;
        } else {
            const tenants = JSON.parse(localStorage.getItem('findr_tenants') || '[]');
            this.currentTenant = tenants.find(t => t.id === this.currentUser.tenantId);
        }
    }

    showLoginPage() {
        document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
        document.getElementById('loginPage').classList.add('active');
        document.querySelector('.sidebar').classList.remove('open');
    }

    showMainApp() {
        this.updateUserInterface();
        this.navigateToPage('home');
        this.updateUserInfo();
        this.loadNotifications();
    }

    updateUserInterface() {
        const body = document.body;
        body.classList.remove('show-admin', 'show-super-admin');
        
        if (this.currentUser.role === 'super_admin') {
            body.classList.add('show-super-admin', 'show-admin');
        } else if (this.currentUser.role === 'tenant_admin') {
            body.classList.add('show-admin');
        }
    }

    updateUserInfo() {
        const userInfo = document.getElementById('userInfo');
        const tenantName = this.currentTenant ? this.currentTenant.name : 'All Organizations';
        userInfo.innerHTML = `
            <strong>${this.currentUser.name}</strong><br>
            <small>${this.currentUser.role.replace('_', ' ').toUpperCase()}</small><br>
            <small>${tenantName}</small>
        `;
    }

    handleLogin(e) {
        e.preventDefault();
        const id = document.getElementById('loginId').value.trim();
        const password = document.getElementById('loginPassword').value;

        // Check super admin
        const superAdmin = JSON.parse(localStorage.getItem('findr_superadmin'));
        if (id === superAdmin.id && password === superAdmin.password) {
            this.currentUser = superAdmin;
            localStorage.setItem('findr_current_user', JSON.stringify(this.currentUser));
            this.showMainApp();
            this.showToast('Welcome Super Admin!', 'success');
            return;
        }

        // Check regular users
        const users = JSON.parse(localStorage.getItem('findr_users') || '[]');
        const user = users.find(u => u.id === id && u.password === password);
        
        if (user) {
            this.currentUser = user;
            localStorage.setItem('findr_current_user', JSON.stringify(this.currentUser));
            this.loadUserTenant();
            this.showMainApp();
            this.showToast(`Welcome ${user.name}!`, 'success');
        } else {
            this.showToast('Invalid credentials', 'error');
        }
    }

    handleLogout() {
        localStorage.removeItem('findr_current_user');
        this.currentUser = null;
        this.currentTenant = null;
        this.showLoginPage();
        this.showToast('Logged out successfully', 'info');
    }

    navigateToPage(pageName) {
        // Update sidebar active state
        document.querySelectorAll('.sidebar__menu a').forEach(link => {
            link.classList.remove('active');
        });
        const activeLink = document.querySelector(`[data-page="${pageName}"]`);
        if (activeLink) {
            activeLink.classList.add('active');
        }

        // Show page using the mapping
        const pageId = this.pageMapping[pageName] || pageName + 'Page';
        
        document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
        const targetPage = document.getElementById(pageId);
        
        if (targetPage) {
            targetPage.classList.add('active');
            // Load page content
            this.loadPageContent(pageName);
        } else {
            console.error(`Page not found: ${pageId}`);
        }
        
        this.closeSidebar();
    }

    loadPageContent(pageName) {
        switch (pageName) {
            case 'home':
                this.loadHomePage();
                break;
            case 'browse':
                this.loadBrowsePage();
                break;
            case 'my-reports':
                this.loadMyReportsPage();
                break;
            case 'admin':
                this.loadAdminPage();
                break;
            case 'tenant-management':
                this.loadTenantManagementPage();
                break;
            case 'feedback':
                this.loadFeedbackPage();
                break;
        }
    }

    loadHomePage() {
        const reports = this.getTenantReports();
        const userReports = reports.filter(r => r.reporterId === this.currentUser.id);
        const foundItems = reports.filter(r => r.status === 'found').length;

        document.getElementById('totalReports').textContent = reports.length;
        document.getElementById('itemsFound').textContent = foundItems;
        document.getElementById('userPoints').textContent = this.currentUser.points || 0;

        // Load recent activity
        this.loadRecentActivity();
    }

    loadRecentActivity() {
        const reports = this.getTenantReports().slice(-5).reverse();
        const activityContainer = document.getElementById('recentActivity');
        
        if (reports.length === 0) {
            activityContainer.innerHTML = '<p class="text-center">No recent activity</p>';
            return;
        }

        activityContainer.innerHTML = reports.map(report => `
            <div class="activity-item">
                <h4>${report.name}</h4>
                <p>${report.status === 'lost' ? 'Lost' : 'Found'} on ${new Date(report.date).toLocaleDateString()}</p>
            </div>
        `).join('');
    }

    loadBrowsePage() {
        this.filterItems();
    }

    filterItems() {
        const reports = this.getTenantReports();
        const statusFilter = document.getElementById('statusFilter')?.value || '';
        const categoryFilter = document.getElementById('categoryFilter')?.value || '';
        const locationFilter = document.getElementById('locationFilter')?.value || '';

        let filteredReports = reports;

        if (statusFilter) {
            filteredReports = filteredReports.filter(r => r.status === statusFilter);
        }
        if (categoryFilter) {
            filteredReports = filteredReports.filter(r => r.category === categoryFilter);
        }
        if (locationFilter) {
            filteredReports = filteredReports.filter(r => r.location === locationFilter);
        }

        this.displayItems(filteredReports);
    }

    displayItems(items) {
        const grid = document.getElementById('itemsGrid');
        if (!grid) return;
        
        if (items.length === 0) {
            grid.innerHTML = '<p class="text-center">No items found</p>';
            return;
        }

        grid.innerHTML = items.map(item => `
            <div class="item-card">
                <div class="item-card__header">
                    <h3 class="item-card__title">${item.name}</h3>
                    <div class="item-card__meta">
                        <span class="status status--${item.status === 'lost' ? 'error' : 'success'}">${item.status.toUpperCase()}</span>
                    </div>
                </div>
                <div class="item-card__body">
                    <p><strong>Category:</strong> ${item.category}</p>
                    <p><strong>Location:</strong> ${item.location}</p>
                    <p><strong>Date:</strong> ${new Date(item.date).toLocaleDateString()}</p>
                    <p>${item.description}</p>
                </div>
                <div class="item-card__footer">
                    <button class="btn btn--outline btn--sm" onclick="app.showItemDetails('${item.id}')">View Details</button>
                    ${item.status === 'found' && item.reporterId !== this.currentUser.id ? 
                        `<button class="btn btn--primary btn--sm" onclick="app.claimItem('${item.id}')">Claim Item</button>` : ''}
                </div>
            </div>
        `).join('');
    }

    showItemDetails(itemId) {
        const reports = JSON.parse(localStorage.getItem('findr_reports') || '[]');
        const item = reports.find(r => r.id === itemId);
        
        if (!item) return;

        const modal = document.getElementById('itemModal');
        const modalTitle = document.getElementById('modalTitle');
        const modalBody = document.getElementById('modalBody');
        const modalFooter = document.getElementById('modalFooter');

        modalTitle.textContent = item.name;
        modalBody.innerHTML = `
            <p><strong>Status:</strong> <span class="status status--${item.status === 'lost' ? 'error' : 'success'}">${item.status.toUpperCase()}</span></p>
            <p><strong>Category:</strong> ${item.category}</p>
            <p><strong>Location:</strong> ${item.location}</p>
            <p><strong>Date:</strong> ${new Date(item.date).toLocaleDateString()}</p>
            <p><strong>Description:</strong> ${item.description}</p>
            <p><strong>Reporter:</strong> ${this.getUserName(item.reporterId)}</p>
        `;

        modalFooter.innerHTML = `
            <button class="btn btn--outline" onclick="app.closeModal()">Close</button>
            ${item.status === 'found' && item.reporterId !== this.currentUser.id ? 
                `<button class="btn btn--primary" onclick="app.claimItem('${item.id}')">Claim Item</button>` : ''}
        `;

        modal.classList.remove('hidden');
    }

    claimItem(itemId) {
        const reason = prompt('Please provide additional details to verify this is your item:');
        if (!reason) return;

        const claims = JSON.parse(localStorage.getItem('findr_claims') || '[]');
        const newClaim = {
            id: 'claim_' + Date.now(),
            itemId: itemId,
            claimantId: this.currentUser.id,
            claimantName: this.currentUser.name,
            reason: reason,
            status: 'pending',
            dateCreated: new Date().toISOString(),
            tenantId: this.currentUser.tenantId || null
        };

        claims.push(newClaim);
        localStorage.setItem('findr_claims', JSON.stringify(claims));

        this.showToast('Claim submitted successfully', 'success');
        this.closeModal();

        // Notify admins
        this.addNotification(`New claim for item: ${this.getItemName(itemId)}`, 'admin');
    }

    loadMyReportsPage() {
        this.loadMyLostItems();
        this.loadMyFoundItems();
        this.loadMyClaims();
    }

    loadMyLostItems() {
        const reports = this.getTenantReports().filter(r => 
            r.reporterId === this.currentUser.id && r.status === 'lost'
        );
        
        const container = document.getElementById('myLostItems');
        if (!container) return;
        
        if (reports.length === 0) {
            container.innerHTML = '<p>You haven\'t reported any lost items yet.</p>';
            return;
        }

        container.innerHTML = reports.map(item => `
            <div class="report-card">
                <div class="report-card__header">
                    <div>
                        <h3 class="report-card__title">${item.name}</h3>
                        <div class="report-card__meta">
                            <span class="status status--error">LOST</span> • ${new Date(item.date).toLocaleDateString()}
                        </div>
                    </div>
                </div>
                <p class="report-card__description">${item.description}</p>
                <div class="report-card__actions">
                    <button class="btn btn--outline btn--sm" onclick="app.showItemDetails('${item.id}')">View Details</button>
                </div>
            </div>
        `).join('');
    }

    loadMyFoundItems() {
        const reports = this.getTenantReports().filter(r => 
            r.reporterId === this.currentUser.id && r.status === 'found'
        );
        
        const container = document.getElementById('myFoundItems');
        if (!container) return;
        
        if (reports.length === 0) {
            container.innerHTML = '<p>You haven\'t reported any found items yet.</p>';
            return;
        }

        container.innerHTML = reports.map(item => `
            <div class="report-card">
                <div class="report-card__header">
                    <div>
                        <h3 class="report-card__title">${item.name}</h3>
                        <div class="report-card__meta">
                            <span class="status status--success">FOUND</span> • ${new Date(item.date).toLocaleDateString()}
                        </div>
                    </div>
                </div>
                <p class="report-card__description">${item.description}</p>
                <div class="report-card__actions">
                    <button class="btn btn--outline btn--sm" onclick="app.showItemDetails('${item.id}')">View Details</button>
                    ${this.getClaimsForItem(item.id).length > 0 ? 
                        `<button class="btn btn--primary btn--sm" onclick="app.showItemClaims('${item.id}')">View Claims (${this.getClaimsForItem(item.id).length})</button>` : ''}
                </div>
            </div>
        `).join('');
    }

    loadMyClaims() {
        const claims = this.getTenantClaims().filter(c => c.claimantId === this.currentUser.id);
        
        const container = document.getElementById('myClaims');
        if (!container) return;
        
        if (claims.length === 0) {
            container.innerHTML = '<p>You haven\'t made any claims yet.</p>';
            return;
        }

        container.innerHTML = claims.map(claim => `
            <div class="report-card">
                <div class="report-card__header">
                    <div>
                        <h3 class="report-card__title">Claim for: ${this.getItemName(claim.itemId)}</h3>
                        <div class="report-card__meta">
                            <span class="status status--${claim.status === 'approved' ? 'success' : claim.status === 'rejected' ? 'error' : 'info'}">${claim.status.toUpperCase()}</span> • ${new Date(claim.dateCreated).toLocaleDateString()}
                        </div>
                    </div>
                </div>
                <p class="report-card__description">${claim.reason}</p>
            </div>
        `).join('');
    }

    handleLostItemReport(e) {
        e.preventDefault();
        
        const formData = {
            id: 'report_' + Date.now(),
            name: document.getElementById('lostItemName').value,
            category: document.getElementById('lostItemCategory').value,
            location: document.getElementById('lostItemLocation').value,
            description: document.getElementById('lostItemDescription').value,
            date: document.getElementById('lostItemDate').value,
            status: 'lost',
            reporterId: this.currentUser.id,
            reporterName: this.currentUser.name,
            dateReported: new Date().toISOString(),
            tenantId: this.currentUser.tenantId || null
        };

        const reports = JSON.parse(localStorage.getItem('findr_reports') || '[]');
        reports.push(formData);
        localStorage.setItem('findr_reports', JSON.stringify(reports));

        this.showToast('Lost item reported successfully', 'success');
        document.getElementById('lostItemForm').reset();
        
        // Check for potential matches
        this.checkForMatches(formData);
    }

    handleFoundItemReport(e) {
        e.preventDefault();
        
        const formData = {
            id: 'report_' + Date.now(),
            name: document.getElementById('foundItemName').value,
            category: document.getElementById('foundItemCategory').value,
            location: document.getElementById('foundItemLocation').value,
            description: document.getElementById('foundItemDescription').value,
            date: document.getElementById('foundItemDate').value,
            status: 'found',
            reporterId: this.currentUser.id,
            reporterName: this.currentUser.name,
            dateReported: new Date().toISOString(),
            tenantId: this.currentUser.tenantId || null
        };

        const reports = JSON.parse(localStorage.getItem('findr_reports') || '[]');
        reports.push(formData);
        localStorage.setItem('findr_reports', JSON.stringify(reports));

        // Award points for found items
        this.awardPoints(10);

        this.showToast('Found item reported successfully! You earned 10 points.', 'success');
        document.getElementById('foundItemForm').reset();
        
        // Check for potential matches
        this.checkForMatches(formData);
    }

    checkForMatches(newReport) {
        const reports = this.getTenantReports();
        const oppositeStatus = newReport.status === 'lost' ? 'found' : 'lost';
        
        const potentialMatches = reports.filter(r => 
            r.status === oppositeStatus && 
            r.category === newReport.category &&
            r.reporterId !== newReport.reporterId
        );

        potentialMatches.forEach(match => {
            this.addNotification(
                `Potential match found: ${newReport.name} (${newReport.status}) might match ${match.name} (${match.status})`,
                match.reporterId
            );
        });
    }

    awardPoints(points) {
        this.currentUser.points = (this.currentUser.points || 0) + points;
        
        // Update in storage
        const users = JSON.parse(localStorage.getItem('findr_users') || '[]');
        const userIndex = users.findIndex(u => u.id === this.currentUser.id);
        if (userIndex !== -1) {
            users[userIndex] = this.currentUser;
            localStorage.setItem('findr_users', JSON.stringify(users));
        }
        
        localStorage.setItem('findr_current_user', JSON.stringify(this.currentUser));
    }

    loadAdminPage() {
        this.loadAdminUsers();
        this.loadAdminReports();
        this.loadAdminClaims();
    }

    loadAdminUsers() {
        const users = this.getTenantUsers();
        const container = document.getElementById('usersList');
        if (!container) return;
        
        container.innerHTML = users.map(user => `
            <div class="admin-item">
                <div class="admin-item__info">
                    <h4>${user.name}</h4>
                    <p>ID: ${user.id} • Points: ${user.points || 0}</p>
                </div>
                <div class="admin-item__actions">
                    <button class="btn btn--outline btn--sm" onclick="app.editUser('${user.id}')">Edit</button>
                    <button class="btn btn--outline btn--sm" onclick="app.deleteUser('${user.id}')">Delete</button>
                </div>
            </div>
        `).join('');
    }

    loadAdminReports() {
        const reports = this.getTenantReports();
        const container = document.getElementById('adminReportsList');
        if (!container) return;
        
        container.innerHTML = reports.map(report => `
            <div class="admin-item">
                <div class="admin-item__info">
                    <h4>${report.name}</h4>
                    <p>${report.status.toUpperCase()} • ${report.reporterName} • ${new Date(report.date).toLocaleDateString()}</p>
                </div>
                <div class="admin-item__actions">
                    <button class="btn btn--outline btn--sm" onclick="app.showItemDetails('${report.id}')">View</button>
                    <button class="btn btn--outline btn--sm" onclick="app.deleteReport('${report.id}')">Delete</button>
                </div>
            </div>
        `).join('');
    }

    loadAdminClaims() {
        const claims = this.getTenantClaims().filter(c => c.status === 'pending');
        const container = document.getElementById('adminClaimsList');
        if (!container) return;
        
        if (claims.length === 0) {
            container.innerHTML = '<p>No pending claims.</p>';
            return;
        }

        container.innerHTML = claims.map(claim => `
            <div class="admin-item">
                <div class="admin-item__info">
                    <h4>Claim for: ${this.getItemName(claim.itemId)}</h4>
                    <p>${claim.claimantName} • ${new Date(claim.dateCreated).toLocaleDateString()}</p>
                    <p><strong>Reason:</strong> ${claim.reason}</p>
                </div>
                <div class="admin-item__actions">
                    <button class="btn btn--primary btn--sm" onclick="app.approveClaim('${claim.id}')">Approve</button>
                    <button class="btn btn--outline btn--sm" onclick="app.rejectClaim('${claim.id}')">Reject</button>
                </div>
            </div>
        `).join('');
    }

    approveClaim(claimId) {
        const claims = JSON.parse(localStorage.getItem('findr_claims') || '[]');
        const claimIndex = claims.findIndex(c => c.id === claimId);
        
        if (claimIndex !== -1) {
            claims[claimIndex].status = 'approved';
            claims[claimIndex].dateProcessed = new Date().toISOString();
            localStorage.setItem('findr_claims', JSON.stringify(claims));
            
            this.addNotification('Your claim has been approved!', claims[claimIndex].claimantId);
            this.showToast('Claim approved', 'success');
            this.loadAdminClaims();
        }
    }

    rejectClaim(claimId) {
        const claims = JSON.parse(localStorage.getItem('findr_claims') || '[]');
        const claimIndex = claims.findIndex(c => c.id === claimId);
        
        if (claimIndex !== -1) {
            claims[claimIndex].status = 'rejected';
            claims[claimIndex].dateProcessed = new Date().toISOString();
            localStorage.setItem('findr_claims', JSON.stringify(claims));
            
            this.addNotification('Your claim has been rejected.', claims[claimIndex].claimantId);
            this.showToast('Claim rejected', 'info');
            this.loadAdminClaims();
        }
    }

    loadTenantManagementPage() {
        if (this.currentUser.role !== 'super_admin') return;
        
        const tenants = JSON.parse(localStorage.getItem('findr_tenants') || '[]');
        const container = document.getElementById('tenantsList');
        if (!container) return;
        
        container.innerHTML = tenants.map(tenant => {
            const users = JSON.parse(localStorage.getItem('findr_users') || '[]');
            const tenantUsers = users.filter(u => u.tenantId === tenant.id);
            const reports = JSON.parse(localStorage.getItem('findr_reports') || '[]');
            const tenantReports = reports.filter(r => r.tenantId === tenant.id);
            
            return `
                <div class="tenant-card">
                    <div class="tenant-card__header">
                        <div>
                            <h3 class="tenant-card__title">${tenant.name}</h3>
                            <p>ID: ${tenant.id}</p>
                        </div>
                    </div>
                    <div class="tenant-card__info">
                        <div class="tenant-card__stat">
                            <strong>${tenantUsers.length}</strong>
                            <span>Users</span>
                        </div>
                        <div class="tenant-card__stat">
                            <strong>${tenantReports.length}</strong>
                            <span>Reports</span>
                        </div>
                        <div class="tenant-card__stat">
                            <strong>${tenant.admins.length}</strong>
                            <span>Admins</span>
                        </div>
                    </div>
                    <div class="tenant-card__actions">
                        <button class="btn btn--outline btn--sm" onclick="app.viewTenant('${tenant.id}')">View Details</button>
                        <button class="btn btn--outline btn--sm" onclick="app.editTenant('${tenant.id}')">Edit</button>
                    </div>
                </div>
            `;
        }).join('');
    }

    loadFeedbackPage() {
        if (this.currentUser.role !== 'super_admin') return;
        
        const feedback = JSON.parse(localStorage.getItem('findr_feedback') || '[]');
        const container = document.getElementById('feedbackList');
        if (!container) return;
        
        if (feedback.length === 0) {
            container.innerHTML = '<p>No feedback received yet.</p>';
            return;
        }

        container.innerHTML = feedback.map(item => `
            <div class="feedback-item">
                <div class="feedback-item__header">
                    <div>
                        <h3 class="feedback-item__subject">${item.subject}</h3>
                        <div class="feedback-item__meta">
                            ${item.userName} • ${new Date(item.date).toLocaleDateString()}
                        </div>
                    </div>
                </div>
                <p class="feedback-item__message">${item.message}</p>
            </div>
        `).join('');
    }

    handleFeedback(e) {
        e.preventDefault();
        
        const feedback = JSON.parse(localStorage.getItem('findr_feedback') || '[]');
        const newFeedback = {
            id: 'feedback_' + Date.now(),
            subject: document.getElementById('feedbackSubject').value,
            message: document.getElementById('feedbackMessage').value,
            userId: this.currentUser.id,
            userName: this.currentUser.name,
            tenantId: this.currentUser.tenantId || null,
            date: new Date().toISOString()
        };

        feedback.push(newFeedback);
        localStorage.setItem('findr_feedback', JSON.stringify(feedback));

        this.showToast('Feedback submitted successfully', 'success');
        document.getElementById('feedbackForm').reset();
    }

    // Utility methods
    getTenantReports() {
        const reports = JSON.parse(localStorage.getItem('findr_reports') || '[]');
        if (this.currentUser.role === 'super_admin') {
            return reports;
        }
        return reports.filter(r => r.tenantId === this.currentUser.tenantId);
    }

    getTenantClaims() {
        const claims = JSON.parse(localStorage.getItem('findr_claims') || '[]');
        if (this.currentUser.role === 'super_admin') {
            return claims;
        }
        return claims.filter(c => c.tenantId === this.currentUser.tenantId);
    }

    getTenantUsers() {
        const users = JSON.parse(localStorage.getItem('findr_users') || '[]');
        if (this.currentUser.role === 'super_admin') {
            return users;
        }
        return users.filter(u => u.tenantId === this.currentUser.tenantId);
    }

    getUserName(userId) {
        if (userId === '1234') return 'Super Admin';
        const users = JSON.parse(localStorage.getItem('findr_users') || '[]');
        const user = users.find(u => u.id === userId);
        return user ? user.name : 'Unknown User';
    }

    getItemName(itemId) {
        const reports = JSON.parse(localStorage.getItem('findr_reports') || '[]');
        const item = reports.find(r => r.id === itemId);
        return item ? item.name : 'Unknown Item';
    }

    getClaimsForItem(itemId) {
        const claims = JSON.parse(localStorage.getItem('findr_claims') || '[]');
        return claims.filter(c => c.itemId === itemId);
    }

    populateSelects() {
        const categories = JSON.parse(localStorage.getItem('findr_categories') || '[]');
        const locations = JSON.parse(localStorage.getItem('findr_locations') || '[]');

        // Populate category selects
        document.querySelectorAll('select[id*="Category"]').forEach(select => {
            select.innerHTML = '<option value="">Select Category</option>' +
                categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
        });

        // Populate location selects
        document.querySelectorAll('select[id*="Location"]').forEach(select => {
            select.innerHTML = '<option value="">Select Location</option>' +
                locations.map(loc => `<option value="${loc}">${loc}</option>`).join('');
        });

        // Populate filter selects
        if (document.getElementById('categoryFilter')) {
            document.getElementById('categoryFilter').innerHTML = '<option value="">All Categories</option>' +
                categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');
        }

        if (document.getElementById('locationFilter')) {
            document.getElementById('locationFilter').innerHTML = '<option value="">All Locations</option>' +
                locations.map(loc => `<option value="${loc}">${loc}</option>`).join('');
        }
    }

    // Sidebar methods
    toggleSidebar() {
        document.getElementById('sidebar').classList.toggle('open');
        document.getElementById('sidebarOverlay').classList.toggle('active');
    }

    closeSidebar() {
        document.getElementById('sidebar').classList.remove('open');
        document.getElementById('sidebarOverlay').classList.remove('active');
    }

    // Tab switching
    switchTab(e) {
        const tabId = e.target.dataset.tab;
        const parentContainer = e.target.closest('.page') || document;
        
        // Update tab buttons
        parentContainer.querySelectorAll('.tab-button').forEach(btn => btn.classList.remove('active'));
        e.target.classList.add('active');
        
        // Update tab content
        parentContainer.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        const targetContent = parentContainer.getElementById(tabId);
        if (targetContent) {
            targetContent.classList.add('active');
        }
    }

    // Modal methods
    closeModal() {
        document.getElementById('itemModal').classList.add('hidden');
    }

    // Notification methods
    loadNotifications() {
        const notifications = JSON.parse(localStorage.getItem('findr_notifications') || '[]');
        const userNotifications = notifications.filter(n => 
            n.userId === this.currentUser.id || 
            (n.userId === 'admin' && ['tenant_admin', 'super_admin'].includes(this.currentUser.role))
        );
        
        const count = userNotifications.filter(n => !n.read).length;
        const countElement = document.getElementById('notificationCount');
        
        if (countElement) {
            if (count > 0) {
                countElement.textContent = count;
                countElement.classList.remove('hidden');
            } else {
                countElement.classList.add('hidden');
            }
        }
    }

    addNotification(message, userId) {
        const notifications = JSON.parse(localStorage.getItem('findr_notifications') || '[]');
        const notification = {
            id: 'notif_' + Date.now(),
            message: message,
            userId: userId,
            date: new Date().toISOString(),
            read: false,
            tenantId: this.currentUser.tenantId || null
        };
        
        notifications.push(notification);
        localStorage.setItem('findr_notifications', JSON.stringify(notifications));
        
        if (userId === this.currentUser.id) {
            this.loadNotifications();
        }
    }

    // Toast notification
    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;
        
        const toast = document.createElement('div');
        toast.className = `toast toast--${type}`;
        toast.textContent = message;
        
        container.appendChild(toast);
        
        setTimeout(() => {
            toast.remove();
        }, 4000);
    }

    // Placeholder methods for admin functions
    showAddUserModal() {
        // Implementation for adding users
        this.showToast('Add User functionality will be implemented', 'info');
    }

    showAddTenantModal() {
        // Implementation for adding tenants
        this.showToast('Add Tenant functionality will be implemented', 'info');
    }

    editUser(userId) {
        this.showToast('Edit User functionality will be implemented', 'info');
    }

    deleteUser(userId) {
        this.showToast('Delete User functionality will be implemented', 'info');
    }

    deleteReport(reportId) {
        this.showToast('Delete Report functionality will be implemented', 'info');
    }

    viewTenant(tenantId) {
        this.showToast('View Tenant functionality will be implemented', 'info');
    }

    editTenant(tenantId) {
        this.showToast('Edit Tenant functionality will be implemented', 'info');
    }

    showItemClaims(itemId) {
        this.showToast('View Claims functionality will be implemented', 'info');
    }
}

// Initialize the application
const app = new FindRApp();