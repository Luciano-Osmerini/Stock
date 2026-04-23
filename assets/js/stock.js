(function () {
	var STORAGE_KEY = 'libreria_stock_items_v1';

	var stock = [];
	var elements = {};
	var editingId = null;

	function init() {
		elements.form = document.getElementById('productForm');
		elements.name = document.getElementById('productName');
		elements.category = document.getElementById('productCategory');
		elements.serial = document.getElementById('productSerial');
		elements.quantity = document.getElementById('productStock');
		elements.price = document.getElementById('productPrice');
		elements.search = document.getElementById('searchInput');
		elements.body = document.getElementById('stockBody');
		elements.summary = document.getElementById('stockSummary');
		elements.inventoryTotal = document.getElementById('inventoryTotal');
		elements.submitBtn = elements.form.querySelector('button[type="submit"]');

		if (!elements.form || !elements.body) {
			return;
		}

		loadStock();
		seedInitialData();
		render();

		elements.form.addEventListener('submit', onAddItem);
		elements.search.addEventListener('input', render);
		elements.body.addEventListener('click', onTableAction);
	}

	function seedInitialData() {
		if (stock.length > 0) {
			return;
		}

		stock = [
			createItem('Lapicera', 'Utiles', 'LP-001', 18, 550),
			createItem('Globos', 'Fiesta', 'GL-210', 40, 120),
			createItem('Colores', 'Utiles', 'CL-088', 10, 3200)
		];

		saveStock();
	}

	function createItem(name, category, serial, quantity, price) {
		return {
			id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
			name: name,
			category: category,
			serial: serial,
			quantity: quantity,
			price: price
		};
	}

	function onAddItem(event) {
		event.preventDefault();

		var name = elements.name.value.trim();
		var category = elements.category.value.trim();
		var serial = elements.serial.value.trim();
		var quantity = Number(elements.quantity.value);
		var price = Number(elements.price.value);

		if (!name || !category || Number.isNaN(quantity) || Number.isNaN(price)) {
			return;
		}

		if (quantity < 0 || price < 0) {
			return;
		}

		if (editingId) {
			var target = stock.find(function (item) { return item.id === editingId; });
			if (target) {
				target.name = name;
				target.category = category;
				target.serial = serial;
				target.quantity = quantity;
				target.price = price;
			}
			editingId = null;
			elements.submitBtn.textContent = 'Agregar';
			elements.submitBtn.classList.remove('editing');
		} else {
			var existing = stock.find(function (item) {
				return item.name.toLowerCase() === name.toLowerCase()
					&& item.category.toLowerCase() === category.toLowerCase()
					&& item.serial.toLowerCase() === serial.toLowerCase();
			});

			if (existing) {
				existing.quantity += quantity;
				existing.price = price;
			} else {
				stock.push(createItem(name, category, serial, quantity, price));
			}
		}

		saveStock();
		elements.form.reset();
		elements.name.focus();
		render();
	}

	function onTableAction(event) {
		var button = event.target.closest('button[data-action]');

		if (!button) {
			return;
		}

		var id = button.getAttribute('data-id');
		var action = button.getAttribute('data-action');
		var item = stock.find(function (current) {
			return current.id === id;
		});

		if (!item) {
			return;
		}

		if (action === 'plus') {
			item.quantity += 1;
		}

		if (action === 'minus') {
			item.quantity = Math.max(0, item.quantity - 1);
		}

		if (action === 'delete') {
			stock = stock.filter(function (current) {
				return current.id !== id;
			});
		}

		if (action === 'edit') {
			editingId = id;
			elements.name.value = item.name;
			elements.category.value = item.category;
			elements.serial.value = item.serial;
			elements.quantity.value = item.quantity;
			elements.price.value = item.price;
			elements.submitBtn.textContent = 'Guardar cambios';
			elements.submitBtn.classList.add('editing');
			elements.name.focus();
			return;
		}

		saveStock();
		render();
	}

	function render() {
		var term = elements.search.value.trim().toLowerCase();
		var filtered = stock.filter(function (item) {
			return item.name.toLowerCase().includes(term)
				|| item.category.toLowerCase().includes(term)
				|| item.serial.toLowerCase().includes(term);
		});

		if (filtered.length === 0) {
			elements.body.innerHTML = '<tr><td colspan="7" class="empty-row">No hay articulos para mostrar.</td></tr>';
		} else {
			elements.body.innerHTML = filtered.map(function (item) {
				var itemTotal = item.quantity * item.price;
				var quantityClass = item.quantity <= 5 ? 'low-stock' : '';

				return [
					'<tr>',
					'<td>' + escapeHtml(item.name) + '</td>',
					'<td>' + escapeHtml(item.category) + '</td>',
					'<td>' + escapeHtml(item.serial || '-') + '</td>',
					'<td class="' + quantityClass + '">' + item.quantity + '</td>',
					'<td>$' + formatMoney(item.price) + '</td>',
					'<td>$' + formatMoney(itemTotal) + '</td>',
					'<td>',
					'<div class="action-group">',
					'<button type="button" class="action-minus" data-action="minus" data-id="' + item.id + '">-</button>',
					'<button type="button" class="action-plus" data-action="plus" data-id="' + item.id + '">+</button>',				'<button type="button" class="action-edit" data-action="edit" data-id="' + item.id + '">&#9998;</button>',					'<button type="button" class="action-delete" data-action="delete" data-id="' + item.id + '">x</button>',
					'</div>',
					'</td>',
					'</tr>'
				].join('');
			}).join('');
		}

		updateSummary(filtered.length);
		updateInventoryTotal();
	}

	function updateSummary(filteredCount) {
		var total = stock.length;
		var label = total === 1 ? 'articulo' : 'articulos';
		var filteredLabel = filteredCount === total ? '' : ' - ' + filteredCount + ' visibles';
		elements.summary.textContent = total + ' ' + label + filteredLabel;
	}

	function updateInventoryTotal() {
		var totalValue = stock.reduce(function (sum, item) {
			return sum + (item.quantity * item.price);
		}, 0);

		elements.inventoryTotal.textContent = 'Total inventario: $' + formatMoney(totalValue);
	}

	function formatMoney(value) {
		return value.toLocaleString('es-AR', {
			minimumFractionDigits: 2,
			maximumFractionDigits: 2
		});
	}

	function saveStock() {
		window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stock));
	}

	function loadStock() {
		try {
			var raw = window.localStorage.getItem(STORAGE_KEY);
			if (!raw) {
				stock = [];
				return;
			}

			var parsed = JSON.parse(raw);
			if (!Array.isArray(parsed)) {
				stock = [];
				return;
			}

			stock = parsed
				.filter(function (item) {
					return item && item.id && item.name && item.category;
				})
				.map(function (item) {
					return {
						id: String(item.id),
						name: String(item.name),
						category: String(item.category),
						serial: String(item.serial || ''),
						quantity: Math.max(0, Number(item.quantity) || 0),
						price: Math.max(0, Number(item.price) || 0)
					};
				});
		} catch (error) {
			stock = [];
		}
	}

	function escapeHtml(text) {
		return text
			.replace(/&/g, '&amp;')
			.replace(/</g, '&lt;')
			.replace(/>/g, '&gt;')
			.replace(/"/g, '&quot;')
			.replace(/'/g, '&#039;');
	}

	document.addEventListener('DOMContentLoaded', init);
})();
