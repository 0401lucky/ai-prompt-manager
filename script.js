// AI Prompt Manager - 主要功能实现
class PromptManager {
    constructor() {
        this.prompts = [];
        this.currentEditId = null;
        this.currentPage = 1;
        this.pageSize = 12;
        this.viewMode = 'grid'; // 'grid' or 'list'
        this.batchMode = false;
        this.selectedPrompts = new Set();
        this.favorites = new Set();
        this.recentUsed = [];
        this.usageCount = new Map();
        this.currentFilter = {
            search: '',
            category: '',
            tag: '',
            sort: 'newest',
            showFavorites: false,
            showRecent: false
        };
        this.init();
    }

    // 初始化应用
    init() {
        this.loadFromStorage();
        this.bindEvents();
        this.render();
        this.updateStats();
    }

    // 绑定事件监听器
    bindEvents() {
        // 添加Prompt按钮
        document.getElementById('addPromptBtn').addEventListener('click', () => {
            this.openModal();
        });

        // 搜索功能
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.filterPrompts();
        });

        // 分类过滤
        document.getElementById('categoryFilter').addEventListener('change', () => {
            this.filterPrompts();
        });

        // 标签过滤
        document.getElementById('tagFilter').addEventListener('change', () => {
            this.filterPrompts();
        });

        // 排序过滤
        document.getElementById('sortFilter').addEventListener('change', () => {
            this.filterPrompts();
        });

        // 收藏夹按钮
        document.getElementById('favoritesBtn').addEventListener('click', () => {
            this.toggleFavoritesView();
        });

        // 最近使用按钮
        document.getElementById('recentBtn').addEventListener('click', () => {
            this.toggleRecentView();
        });

        // 视图切换
        document.getElementById('gridViewBtn').addEventListener('click', () => {
            this.setViewMode('grid');
        });

        document.getElementById('listViewBtn').addEventListener('click', () => {
            this.setViewMode('list');
        });

        // 批量操作
        document.getElementById('batchModeBtn').addEventListener('click', () => {
            this.toggleBatchMode();
        });

        document.getElementById('cancelBatchBtn').addEventListener('click', () => {
            this.exitBatchMode();
        });

        document.getElementById('selectAllBtn').addEventListener('click', () => {
            this.selectAllPrompts();
        });

        document.getElementById('batchDeleteBtn').addEventListener('click', () => {
            this.batchDeletePrompts();
        });

        document.getElementById('batchFavoriteBtn').addEventListener('click', () => {
            this.batchToggleFavorites();
        });

        // 分页控件
        document.getElementById('prevPageBtn').addEventListener('click', () => {
            this.goToPage(this.currentPage - 1);
        });

        document.getElementById('nextPageBtn').addEventListener('click', () => {
            this.goToPage(this.currentPage + 1);
        });

        document.getElementById('pageSizeSelect').addEventListener('change', (e) => {
            this.pageSize = parseInt(e.target.value);
            this.currentPage = 1;
            this.filterPrompts();
        });

        // 加载更多
        document.getElementById('loadMoreBtn').addEventListener('click', () => {
            this.loadMore();
        });

        // 模态框相关事件
        document.getElementById('closeModal').addEventListener('click', () => {
            this.closeModal();
        });

        document.getElementById('cancelBtn').addEventListener('click', () => {
            this.closeModal();
        });

        // 表单提交
        document.getElementById('promptForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.savePrompt();
        });

        // 确认删除模态框
        document.getElementById('confirmCancel').addEventListener('click', () => {
            this.closeConfirmModal();
        });

        document.getElementById('confirmDelete').addEventListener('click', () => {
            this.confirmDelete();
        });

        // 点击模态框外部关闭
        window.addEventListener('click', (e) => {
            const promptModal = document.getElementById('promptModal');
            const confirmModal = document.getElementById('confirmModal');
            if (e.target === promptModal) {
                this.closeModal();
            }
            if (e.target === confirmModal) {
                this.closeConfirmModal();
            }
        });

        // 键盘快捷键
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + N 添加新Prompt
            if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
                e.preventDefault();
                this.openModal();
            }
            // ESC 关闭模态框
            if (e.key === 'Escape') {
                this.closeModal();
                this.closeConfirmModal();
            }
        });
    }

    // 从本地存储加载数据
    loadFromStorage() {
        const stored = localStorage.getItem('aiPrompts');
        if (stored) {
            try {
                this.prompts = JSON.parse(stored);
            } catch (e) {
                console.error('加载数据失败:', e);
                this.prompts = [];
            }
        }

        // 加载收藏夹
        const favorites = localStorage.getItem('aiFavorites');
        if (favorites) {
            try {
                this.favorites = new Set(JSON.parse(favorites));
            } catch (e) {
                this.favorites = new Set();
            }
        }

        // 加载最近使用
        const recent = localStorage.getItem('aiRecentUsed');
        if (recent) {
            try {
                this.recentUsed = JSON.parse(recent);
            } catch (e) {
                this.recentUsed = [];
            }
        }

        // 加载使用统计
        const usage = localStorage.getItem('aiUsageCount');
        if (usage) {
            try {
                this.usageCount = new Map(JSON.parse(usage));
            } catch (e) {
                this.usageCount = new Map();
            }
        }
    }

    // 保存到本地存储
    saveToStorage() {
        try {
            localStorage.setItem('aiPrompts', JSON.stringify(this.prompts));
            localStorage.setItem('aiFavorites', JSON.stringify([...this.favorites]));
            localStorage.setItem('aiRecentUsed', JSON.stringify(this.recentUsed));
            localStorage.setItem('aiUsageCount', JSON.stringify([...this.usageCount]));
        } catch (e) {
            console.error('保存数据失败:', e);
            this.showNotification('保存失败，请检查存储空间', 'error');
        }
    }

    // 生成唯一ID
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    // 打开模态框
    openModal(prompt = null) {
        const modal = document.getElementById('promptModal');
        const title = document.getElementById('modalTitle');
        const form = document.getElementById('promptForm');
        
        if (prompt) {
            // 编辑模式
            title.textContent = '编辑Prompt';
            this.currentEditId = prompt.id;
            document.getElementById('promptTitle').value = prompt.title;
            document.getElementById('promptContent').value = prompt.content;
            document.getElementById('promptCategory').value = prompt.category || '';
            document.getElementById('promptTags').value = prompt.tags ? prompt.tags.join(', ') : '';
            document.getElementById('promptDescription').value = prompt.description || '';
            document.getElementById('promptFavorite').checked = this.favorites.has(prompt.id);
        } else {
            // 添加模式
            title.textContent = '添加新Prompt';
            this.currentEditId = null;
            form.reset();
            document.getElementById('promptFavorite').checked = false;
        }
        
        modal.style.display = 'block';
        document.getElementById('promptTitle').focus();
    }

    // 关闭模态框
    closeModal() {
        document.getElementById('promptModal').style.display = 'none';
        this.currentEditId = null;
    }

    // 保存Prompt
    savePrompt() {
        const title = document.getElementById('promptTitle').value.trim();
        const content = document.getElementById('promptContent').value.trim();
        const category = document.getElementById('promptCategory').value.trim();
        const tagsInput = document.getElementById('promptTags').value.trim();
        const description = document.getElementById('promptDescription').value.trim();
        const isFavorite = document.getElementById('promptFavorite').checked;

        if (!title || !content) {
            this.showNotification('标题和内容不能为空', 'error');
            return;
        }

        const tags = tagsInput ? tagsInput.split(',').map(tag => tag.trim()).filter(tag => tag) : [];

        const promptData = {
            title,
            content,
            category: category || '未分类',
            tags,
            description,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        if (this.currentEditId) {
            // 更新现有Prompt
            const index = this.prompts.findIndex(p => p.id === this.currentEditId);
            if (index !== -1) {
                promptData.id = this.currentEditId;
                promptData.createdAt = this.prompts[index].createdAt;
                this.prompts[index] = promptData;
                
                // 更新收藏状态
                if (isFavorite) {
                    this.favorites.add(this.currentEditId);
                } else {
                    this.favorites.delete(this.currentEditId);
                }
                
                this.showNotification('Prompt更新成功', 'success');
            }
        } else {
            // 添加新Prompt
            promptData.id = this.generateId();
            this.prompts.unshift(promptData);
            
            // 添加到收藏夹
            if (isFavorite) {
                this.favorites.add(promptData.id);
            }
            
            this.showNotification('Prompt添加成功', 'success');
        }

        this.saveToStorage();
        this.render();
        this.updateStats();
        this.updateFilters();
        this.closeModal();
    }

    // 删除Prompt
    deletePrompt(id) {
        this.deleteId = id;
        document.getElementById('confirmModal').style.display = 'block';
    }

    // 确认删除
    confirmDelete() {
        if (this.deleteId) {
            this.prompts = this.prompts.filter(p => p.id !== this.deleteId);
            this.favorites.delete(this.deleteId);
            this.recentUsed = this.recentUsed.filter(id => id !== this.deleteId);
            this.usageCount.delete(this.deleteId);
            this.saveToStorage();
            this.render();
            this.updateStats();
            this.updateFilters();
            this.showNotification('Prompt删除成功', 'success');
            this.deleteId = null;
        }
        this.closeConfirmModal();
    }

    // 关闭确认删除模态框
    closeConfirmModal() {
        document.getElementById('confirmModal').style.display = 'none';
        this.deleteId = null;
    }

    // 复制Prompt内容
    async copyPrompt(content, promptId) {
        try {
            await navigator.clipboard.writeText(content);
            this.showNotification('内容已复制到剪贴板', 'success');
            
            // 记录使用
            this.recordUsage(promptId);
        } catch (err) {
            // 降级方案
            const textArea = document.createElement('textarea');
            textArea.value = content;
            document.body.appendChild(textArea);
            textArea.select();
            try {
                document.execCommand('copy');
                this.showNotification('内容已复制到剪贴板', 'success');
                this.recordUsage(promptId);
            } catch (e) {
                this.showNotification('复制失败，请手动复制', 'error');
            }
            document.body.removeChild(textArea);
        }
    }

    // 记录使用情况
    recordUsage(promptId) {
        // 更新使用次数
        const count = this.usageCount.get(promptId) || 0;
        this.usageCount.set(promptId, count + 1);
        
        // 更新最近使用列表
        this.recentUsed = this.recentUsed.filter(id => id !== promptId);
        this.recentUsed.unshift(promptId);
        
        // 保持最近使用列表不超过50个
        if (this.recentUsed.length > 50) {
            this.recentUsed = this.recentUsed.slice(0, 50);
        }
        
        this.saveToStorage();
    }

    // 过滤Prompts
    filterPrompts() {
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const categoryFilter = document.getElementById('categoryFilter').value;
        const tagFilter = document.getElementById('tagFilter').value;
        const sortFilter = document.getElementById('sortFilter').value;

        // 更新当前过滤器状态
        this.currentFilter = {
            search: searchTerm,
            category: categoryFilter,
            tag: tagFilter,
            sort: sortFilter,
            showFavorites: this.currentFilter.showFavorites,
            showRecent: this.currentFilter.showRecent
        };

        let filteredPrompts = this.prompts;

        // 搜索过滤
        if (searchTerm) {
            filteredPrompts = filteredPrompts.filter(prompt => 
                prompt.title.toLowerCase().includes(searchTerm) ||
                prompt.content.toLowerCase().includes(searchTerm) ||
                (prompt.description && prompt.description.toLowerCase().includes(searchTerm)) ||
                prompt.category.toLowerCase().includes(searchTerm) ||
                prompt.tags.some(tag => tag.toLowerCase().includes(searchTerm))
            );
        }

        // 分类过滤
        if (categoryFilter) {
            filteredPrompts = filteredPrompts.filter(prompt => prompt.category === categoryFilter);
        }

        // 标签过滤
        if (tagFilter) {
            filteredPrompts = filteredPrompts.filter(prompt => prompt.tags.includes(tagFilter));
        }

        // 收藏夹过滤
        if (this.currentFilter.showFavorites) {
            filteredPrompts = filteredPrompts.filter(prompt => this.favorites.has(prompt.id));
        }

        // 最近使用过滤
        if (this.currentFilter.showRecent) {
            filteredPrompts = filteredPrompts.filter(prompt => this.recentUsed.includes(prompt.id));
        }

        // 排序
        filteredPrompts = this.sortPrompts(filteredPrompts, sortFilter);

        this.renderPrompts(filteredPrompts);
        this.updateStats(filteredPrompts.length);
    }

    // 排序Prompts
    sortPrompts(prompts, sortType) {
        switch (sortType) {
            case 'newest':
                return prompts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            case 'oldest':
                return prompts.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
            case 'title':
                return prompts.sort((a, b) => a.title.localeCompare(b.title));
            case 'usage':
                return prompts.sort((a, b) => {
                    const usageA = this.usageCount.get(a.id) || 0;
                    const usageB = this.usageCount.get(b.id) || 0;
                    return usageB - usageA;
                });
            default:
                return prompts;
        }
    }

    // 更新过滤器选项
    updateFilters() {
        this.updateCategoryFilter();
        this.updateTagFilter();
    }

    // 更新分类过滤器
    updateCategoryFilter() {
        const categoryFilter = document.getElementById('categoryFilter');
        const categories = [...new Set(this.prompts.map(p => p.category))].sort();
        
        const currentValue = categoryFilter.value;
        categoryFilter.innerHTML = '<option value="">所有分类</option>' +
            categories.map(cat => `<option value="${this.escapeHtml(cat)}">${this.escapeHtml(cat)}</option>`).join('');
        
        if (categories.includes(currentValue)) {
            categoryFilter.value = currentValue;
        }
    }

    // 更新标签过滤器
    updateTagFilter() {
        const tagFilter = document.getElementById('tagFilter');
        const tags = [...new Set(this.prompts.flatMap(p => p.tags))].sort();
        
        const currentValue = tagFilter.value;
        tagFilter.innerHTML = '<option value="">所有标签</option>' +
            tags.map(tag => `<option value="${this.escapeHtml(tag)}">${this.escapeHtml(tag)}</option>`).join('');
        
        if (tags.includes(currentValue)) {
            tagFilter.value = currentValue;
        }
    }

    // 渲染Prompts
    render() {
        this.renderPrompts(this.prompts);
        this.updateFilters();
    }

    // 渲染Prompt列表
    renderPrompts(prompts) {
        const grid = document.getElementById('promptsGrid');
        const emptyState = document.getElementById('emptyState');

        if (prompts.length === 0) {
            grid.style.display = 'none';
            emptyState.style.display = 'block';
            this.updatePagination(0);
            return;
        }

        grid.style.display = 'grid';
        emptyState.style.display = 'none';

        // 分页处理
        const totalPages = Math.ceil(prompts.length / this.pageSize);
        const startIndex = (this.currentPage - 1) * this.pageSize;
        const endIndex = startIndex + this.pageSize;
        const paginatedPrompts = prompts.slice(startIndex, endIndex);

        // 设置容器类名
        grid.className = `prompts-grid ${this.viewMode}-view ${this.batchMode ? 'batch-mode' : ''}`;

        grid.innerHTML = paginatedPrompts.map(prompt => this.createPromptCard(prompt)).join('');

        // 绑定卡片事件
        this.bindCardEvents();
        this.updatePagination(prompts.length);
    }

    // 创建Prompt卡片
    createPromptCard(prompt) {
        const date = new Date(prompt.createdAt).toLocaleDateString('zh-CN');
        const tagsHtml = prompt.tags.map(tag => `<span class="tag">${this.escapeHtml(tag)}</span>`).join('');
        const isFavorite = this.favorites.has(prompt.id);
        const usageCount = this.usageCount.get(prompt.id) || 0;
        const isSelected = this.selectedPrompts.has(prompt.id);
        
        return `
            <div class="prompt-card fade-in ${isSelected ? 'selected' : ''}" data-id="${prompt.id}">
                ${this.batchMode ? `
                    <div class="batch-checkbox">
                        <input type="checkbox" ${isSelected ? 'checked' : ''} 
                               onchange="promptManager.togglePromptSelection('${prompt.id}')">
                    </div>
                ` : ''}
                <div class="prompt-header">
                    <h3 class="prompt-title">${this.escapeHtml(prompt.title)}</h3>
                    <div class="prompt-actions">
                        <button class="action-btn favorite-btn ${isFavorite ? 'active' : ''}" title="${isFavorite ? '取消收藏' : '收藏'}" data-action="favorite">
                            <i class="fas fa-heart"></i>
                        </button>
                        <button class="action-btn copy-btn" title="复制内容" data-action="copy">
                            <i class="fas fa-copy"></i>
                        </button>
                        <button class="action-btn edit-btn" title="编辑" data-action="edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn delete-btn" title="删除" data-action="delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                
                <div class="prompt-content">${this.escapeHtml(prompt.content)}</div>
                
                ${prompt.description ? `<div class="prompt-description">${this.escapeHtml(prompt.description)}</div>` : ''}
                
                <div class="prompt-meta">
                    <div>
                        <span class="prompt-category">${this.escapeHtml(prompt.category)}</span>
                        ${usageCount > 0 ? `<span class="usage-count">使用 ${usageCount} 次</span>` : ''}
                    </div>
                    <div class="prompt-tags">${tagsHtml}</div>
                </div>
                
                <div class="prompt-date">创建于 ${date}</div>
            </div>
        `;
    }

    // 编辑Prompt
    editPrompt(id) {
        const prompt = this.prompts.find(p => p.id === id);
        if (prompt) {
            this.openModal(prompt);
        }
    }

    // 格式化日期
    formatDate(dateString) {
        return new Date(dateString).toLocaleDateString('zh-CN');
    }

    // 绑定卡片事件
    bindCardEvents() {
        document.querySelectorAll('.prompt-card').forEach(card => {
            const id = card.dataset.id;
            const prompt = this.prompts.find(p => p.id === id);
            
            if (!prompt) return;

            card.querySelectorAll('.action-btn').forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const action = btn.dataset.action;
                    
                    switch (action) {
                        case 'favorite':
                            this.toggleFavorite(prompt.id);
                            break;
                        case 'copy':
                            this.copyPrompt(prompt.content, prompt.id);
                            btn.classList.add('pulse');
                            setTimeout(() => btn.classList.remove('pulse'), 300);
                            break;
                        case 'edit':
                            this.openModal(prompt);
                            break;
                        case 'delete':
                            this.deletePrompt(id);
                            break;
                    }
                });
            });
        });
    }

    // 更新统计信息
    updateStats(filteredCount = null) {
        const totalCount = this.prompts.length;
        const categories = [...new Set(this.prompts.map(p => p.category))];
        const tags = [...new Set(this.prompts.flatMap(p => p.tags))];
        const displayCount = filteredCount !== null ? filteredCount : totalCount;
        
        const totalElement = document.getElementById('totalCount');
        const categoryElement = document.getElementById('categoryCount');
        const tagElement = document.getElementById('tagCount');
        const displayElement = document.getElementById('displayCount');
        
        if (totalElement) totalElement.textContent = totalCount;
        if (categoryElement) categoryElement.textContent = categories.length;
        if (tagElement) tagElement.textContent = tags.length;
        if (displayElement) displayElement.textContent = displayCount;
    }

    // 显示通知
    showNotification(message, type = 'info') {
        // 移除现有通知
        const existing = document.querySelector('.notification');
        if (existing) {
            existing.remove();
        }

        const notification = document.createElement('div');
        notification.className = `notification copy-success`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check' : type === 'error' ? 'exclamation-triangle' : 'info'}"></i>
            ${message}
        `;
        
        if (type === 'error') {
            notification.style.background = '#e74c3c';
        }
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    // HTML转义
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // JavaScript字符串转义
    escapeForJs(text) {
        return text.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$');
    }

    // 切换收藏状态
    toggleFavorite(id) {
        if (this.favorites.has(id)) {
            this.favorites.delete(id);
            this.showNotification('已取消收藏', 'info');
        } else {
            this.favorites.add(id);
            this.showNotification('已添加到收藏夹', 'success');
        }
        this.saveToStorage();
        this.render();
    }

    // 切换收藏夹视图
    toggleFavoritesView() {
        this.currentFilter.showFavorites = !this.currentFilter.showFavorites;
        this.currentFilter.showRecent = false;
        this.currentPage = 1;
        this.filterPrompts();
        
        const btn = document.getElementById('favoritesBtn');
        btn.classList.toggle('active', this.currentFilter.showFavorites);
        document.getElementById('recentBtn').classList.remove('active');
    }

    // 切换最近使用视图
    toggleRecentView() {
        this.currentFilter.showRecent = !this.currentFilter.showRecent;
        this.currentFilter.showFavorites = false;
        this.currentPage = 1;
        this.filterPrompts();
        
        const btn = document.getElementById('recentBtn');
        btn.classList.toggle('active', this.currentFilter.showRecent);
        document.getElementById('favoritesBtn').classList.remove('active');
    }

    // 设置视图模式
    setViewMode(mode) {
        this.viewMode = mode;
        document.getElementById('gridViewBtn').classList.toggle('active', mode === 'grid');
        document.getElementById('listViewBtn').classList.toggle('active', mode === 'list');
        this.render();
    }

    // 切换批量模式
    toggleBatchMode() {
        this.batchMode = !this.batchMode;
        this.selectedPrompts.clear();
        
        document.getElementById('batchModeBtn').classList.toggle('active', this.batchMode);
        document.getElementById('batchActions').style.display = this.batchMode ? 'flex' : 'none';
        
        this.render();
    }

    // 退出批量模式
    exitBatchMode() {
        this.batchMode = false;
        this.selectedPrompts.clear();
        
        document.getElementById('batchModeBtn').classList.remove('active');
        document.getElementById('batchActions').style.display = 'none';
        
        this.render();
    }

    // 切换Prompt选择状态
    togglePromptSelection(id) {
        if (this.selectedPrompts.has(id)) {
            this.selectedPrompts.delete(id);
        } else {
            this.selectedPrompts.add(id);
        }
        this.updateBatchActions();
    }

    // 全选Prompts
    selectAllPrompts() {
        const visiblePrompts = document.querySelectorAll('.prompt-card');
        visiblePrompts.forEach(card => {
            const id = card.dataset.id;
            this.selectedPrompts.add(id);
        });
        this.render();
        this.updateBatchActions();
    }

    // 更新批量操作按钮状态
    updateBatchActions() {
        const selectedCount = this.selectedPrompts.size;
        document.getElementById('batchDeleteBtn').disabled = selectedCount === 0;
        document.getElementById('batchFavoriteBtn').disabled = selectedCount === 0;
        
        const countElement = document.getElementById('selectedCount');
        if (countElement) {
            countElement.textContent = selectedCount;
        }
    }

    // 批量删除
    batchDeletePrompts() {
        if (this.selectedPrompts.size === 0) return;
        
        if (confirm(`确定要删除选中的 ${this.selectedPrompts.size} 个Prompt吗？`)) {
            // 清理相关数据
            this.selectedPrompts.forEach(id => {
                this.favorites.delete(id);
                this.recentUsed = this.recentUsed.filter(recentId => recentId !== id);
                this.usageCount.delete(id);
            });
            
            this.prompts = this.prompts.filter(p => !this.selectedPrompts.has(p.id));
            this.selectedPrompts.clear();
            this.saveToStorage();
            this.render();
            this.updateStats();
            this.showNotification('批量删除成功', 'success');
        }
    }

    // 批量切换收藏
    batchToggleFavorites() {
        if (this.selectedPrompts.size === 0) return;
        
        let addedCount = 0;
        let removedCount = 0;
        
        this.selectedPrompts.forEach(id => {
            if (this.favorites.has(id)) {
                this.favorites.delete(id);
                removedCount++;
            } else {
                this.favorites.add(id);
                addedCount++;
            }
        });
        
        this.selectedPrompts.clear();
        this.saveToStorage();
        this.render();
        
        if (addedCount > 0 && removedCount > 0) {
            this.showNotification(`已添加 ${addedCount} 个，移除 ${removedCount} 个收藏`, 'success');
        } else if (addedCount > 0) {
            this.showNotification(`已添加 ${addedCount} 个到收藏夹`, 'success');
        } else {
            this.showNotification(`已移除 ${removedCount} 个收藏`, 'success');
        }
    }

    // 跳转到指定页面
    goToPage(page) {
        const totalPages = Math.ceil(this.prompts.length / this.pageSize);
        if (page < 1 || page > totalPages) return;
        
        this.currentPage = page;
        this.filterPrompts();
    }

    // 更新分页控件
    updatePagination(totalItems) {
        const totalPages = Math.ceil(totalItems / this.pageSize) || 1;
        
        const prevBtn = document.getElementById('prevPageBtn');
        const nextBtn = document.getElementById('nextPageBtn');
        const pageInfo = document.getElementById('pageInfo');
        
        if (prevBtn) prevBtn.disabled = this.currentPage <= 1;
        if (nextBtn) nextBtn.disabled = this.currentPage >= totalPages;
        
        if (pageInfo) {
            pageInfo.textContent = totalItems > 0 ? `第 ${this.currentPage} 页，共 ${totalPages} 页` : '暂无数据';
        }
        
        // 显示/隐藏分页控件
        const paginationContainer = document.querySelector('.pagination');
        if (paginationContainer) {
            paginationContainer.style.display = totalPages > 1 ? 'flex' : 'none';
        }
    }

    // 加载更多
    loadMore() {
        this.pageSize += 12;
        this.filterPrompts();
    }

    // 导出数据
    exportData() {
        const dataStr = JSON.stringify(this.prompts, null, 2);
        const dataBlob = new Blob([dataStr], {type: 'application/json'});
        const url = URL.createObjectURL(dataBlob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = `ai-prompts-${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        
        URL.revokeObjectURL(url);
        this.showNotification('数据导出成功', 'success');
    }

    // 导入数据
    importData(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const importedPrompts = JSON.parse(e.target.result);
                if (Array.isArray(importedPrompts)) {
                    // 合并数据，避免重复
                    const existingIds = new Set(this.prompts.map(p => p.id));
                    const newPrompts = importedPrompts.filter(p => !existingIds.has(p.id));
                    
                    this.prompts = [...newPrompts, ...this.prompts];
                    this.saveToStorage();
                    this.render();
                    this.updateStats();
                    this.showNotification(`成功导入 ${newPrompts.length} 个Prompt`, 'success');
                } else {
                    throw new Error('无效的数据格式');
                }
            } catch (error) {
                this.showNotification('导入失败：文件格式错误', 'error');
            }
        };
        reader.readAsText(file);
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    window.promptManager = new PromptManager();
    
    // 添加一些示例数据（仅在首次使用时）
    if (window.promptManager.prompts.length === 0) {
        const samplePrompts = [
            {
                id: 'sample1',
                title: '创意文案生成器',
                content: '请为我的产品写一段创意文案。产品信息：[产品名称]，主要功能：[功能描述]，目标用户：[用户群体]。要求文案有吸引力，突出产品优势，字数控制在100字以内。',
                category: '营销文案',
                tags: ['文案', '创意', '营销'],
                description: '用于生成产品营销文案，适合电商、广告等场景',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: 'sample2',
                title: '代码审查助手',
                content: '请帮我审查以下代码，重点关注：1. 代码逻辑是否正确 2. 是否存在潜在的bug 3. 代码风格和最佳实践 4. 性能优化建议。代码如下：\n[在此粘贴代码]',
                category: '编程开发',
                tags: ['代码审查', '编程', '优化'],
                description: '专业的代码审查工具，帮助提升代码质量',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            },
            {
                id: 'sample3',
                title: '英语学习伙伴',
                content: '请扮演我的英语学习伙伴，用英语与我对话。话题：[指定话题]。请在对话中：1. 使用适合我水平的词汇和语法 2. 在我犯错时温和地纠正 3. 鼓励我多说多练 4. 提供实用的表达方式。我的英语水平：[初级/中级/高级]',
                category: '语言学习',
                tags: ['英语', '对话', '学习'],
                description: '个性化的英语学习助手，提供对话练习',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            }
        ];
        
        window.promptManager.prompts = samplePrompts;
        window.promptManager.saveToStorage();
        window.promptManager.render();
        window.promptManager.updateStats();
    }
});

// 添加导入导出功能的快捷键
document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.shiftKey) {
        if (e.key === 'E') {
            e.preventDefault();
            window.promptManager.exportData();
        }
    }
});

// 添加拖拽导入功能
document.addEventListener('dragover', (e) => {
    e.preventDefault();
});

document.addEventListener('drop', (e) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].type === 'application/json') {
        window.promptManager.importData(files[0]);
    }
});