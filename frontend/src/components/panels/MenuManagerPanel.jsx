import { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Trash2, Upload } from 'lucide-react';
import { categoriesApi, foodsApi, uploadApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatCurrency } from '../../utils/formatters';
import { Modal } from '../Modal';

export const MenuManagerPanel = () => {
  const toast = useToast();
  const [categories, setCategories] = useState([]);
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);

  const [foodModalOpen, setFoodModalOpen] = useState(false);
  const [editingFood, setEditingFood] = useState(null);
  const [foodForm, setFoodForm] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    image: '',
    isVegetarian: false,
    spiceLevel: 'Mild',
    preparationTimeMinutes: 20,
    isAvailable: true,
  });

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({ name: '', description: '', displayOrder: 0 });
  const [uploading, setUploading] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [cats, items] = await Promise.all([
        categoriesApi.getAll({ includeInactive: 'true' }),
        foodsApi.getAll(),
      ]);
      setCategories(cats);
      setFoods(items);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openFoodModal = (food = null) => {
    setEditingFood(food);
    setFoodForm(
      food
        ? {
            name: food.name,
            description: food.description,
            price: food.price,
            category: food.category?._id || food.category || '',
            image: food.image || '',
            isVegetarian: Boolean(food.isVegetarian),
            spiceLevel: food.spiceLevel || 'Mild',
            preparationTimeMinutes: food.preparationTimeMinutes || 20,
            isAvailable: food.isAvailable,
          }
        : {
            name: '',
            description: '',
            price: '',
            category: categories[0]?._id || '',
            image: '',
            isVegetarian: false,
            spiceLevel: 'Mild',
            preparationTimeMinutes: 20,
            isAvailable: true,
          }
    );
    setFoodModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadApi.uploadImage(file, 'grand-horizon/foods');
      setFoodForm((prev) => ({ ...prev, image: res.url }));
      toast.success('Image uploaded');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleFoodSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...foodForm,
        price: Number(foodForm.price),
        preparationTimeMinutes: Number(foodForm.preparationTimeMinutes),
      };
      if (editingFood) {
        await foodsApi.update(editingFood._id, payload);
        toast.success('Dish updated');
      } else {
        await foodsApi.create(payload);
        toast.success('Dish created');
      }
      setFoodModalOpen(false);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const toggleAvailability = async (food) => {
    try {
      await foodsApi.update(food._id, { isAvailable: !food.isAvailable });
      toast.success(`${food.name} marked ${!food.isAvailable ? 'Available' : 'Unavailable'}`);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteFood = async (id) => {
    try {
      await foodsApi.remove(id);
      toast.success('Dish deleted');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openCatModal = (cat = null) => {
    setEditingCat(cat);
    setCatForm(
      cat
        ? { name: cat.name, description: cat.description || '', displayOrder: cat.displayOrder || 0 }
        : { name: '', description: '', displayOrder: categories.length + 1 }
    );
    setCatModalOpen(true);
  };

  const handleCatSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingCat) {
        await categoriesApi.update(editingCat._id, catForm);
        toast.success('Category updated');
      } else {
        await categoriesApi.create(catForm);
        toast.success('Category created');
      }
      setCatModalOpen(false);
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteCat = async (id) => {
    try {
      await categoriesApi.remove(id);
      toast.success('Category deleted');
      loadAll();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <p className="text-sm text-navy/60">Loading menu items...</p>;

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Categories */}
      <div className="card-surface p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-lg font-bold text-navy sm:text-xl">Food Categories</h2>
          <button type="button" onClick={() => openCatModal()} className="btn-outline py-1.5 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Category
          </button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <div
              key={cat._id}
              className="flex items-center justify-between rounded-xl border border-navy/10 bg-cream/60 p-3.5"
            >
              <div>
                <p className="font-semibold text-navy">{cat.name}</p>
                <p className="text-xs text-navy/60 line-clamp-1">{cat.description}</p>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => openCatModal(cat)}
                  className="rounded-lg p-1.5 text-navy/70 hover:bg-sand"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCat(cat._id)}
                  className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Food Items */}
      <div className="card-surface p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-lg font-bold text-navy sm:text-xl">Menu Items ({foods.length})</h2>
          <button type="button" onClick={() => openFoodModal()} className="btn-primary py-2 text-xs">
            <Plus className="h-4 w-4" /> Add Menu Item
          </button>
        </div>

        <div className="-mx-4 mt-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-navy/10 text-xs uppercase text-navy/55 whitespace-nowrap">
                <th className="py-2.5 pr-4">Dish</th>
                <th className="py-2.5 px-4">Category</th>
                <th className="py-2.5 px-4">Price</th>
                <th className="py-2.5 px-4">Availability</th>
                <th className="py-2.5 pl-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/10">
              {foods.map((food) => (
                <tr key={food._id}>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={food.image || '/images/food-placeholder.svg'}
                        alt={food.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = '/images/food-placeholder.svg';
                        }}
                        className="h-10 w-14 shrink-0 rounded-lg object-cover"
                      />
                      <div>
                        <p className="font-semibold text-navy">{food.name}</p>
                        <p className="text-xs text-navy/55">
                          {food.isVegetarian ? 'Veg' : 'Non-Veg'} • {food.spiceLevel}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-navy/75">{food.category?.name}</td>
                  <td className="py-3 px-4 font-semibold text-navy">{formatCurrency(food.price)}</td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => toggleAvailability(food)}
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        food.isAvailable
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {food.isAvailable ? 'Available' : 'Out of Stock'}
                    </button>
                  </td>
                  <td className="py-3 pl-4 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => openFoodModal(food)}
                        className="rounded-lg border border-navy/15 p-1.5 text-navy hover:bg-sand"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteFood(food._id)}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Food Modal */}
      <Modal
        isOpen={foodModalOpen}
        onClose={() => setFoodModalOpen(false)}
        title={editingFood ? 'Edit Menu Item' : 'Add Menu Item'}
      >
        <form onSubmit={handleFoodSubmit} className="space-y-4">
          <input
            type="text"
            required
            placeholder="Dish Name"
            value={foodForm.name}
            onChange={(e) => setFoodForm({ ...foodForm, name: e.target.value })}
            className="input-field"
          />
          <textarea
            rows={2}
            required
            placeholder="Description"
            value={foodForm.description}
            onChange={(e) => setFoodForm({ ...foodForm, description: e.target.value })}
            className="input-field"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="number"
              required
              min="1"
              placeholder="Price (INR)"
              value={foodForm.price}
              onChange={(e) => setFoodForm({ ...foodForm, price: e.target.value })}
              className="input-field"
            />
            <select
              required
              value={foodForm.category}
              onChange={(e) => setFoodForm({ ...foodForm, category: e.target.value })}
              className="input-field"
            >
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select
              value={foodForm.spiceLevel}
              onChange={(e) => setFoodForm({ ...foodForm, spiceLevel: e.target.value })}
              className="input-field"
            >
              {['None', 'Mild', 'Medium', 'Hot'].map((s) => (
                <option key={s} value={s}>
                  Spice: {s}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="1"
              placeholder="Prep mins"
              value={foodForm.preparationTimeMinutes}
              onChange={(e) =>
                setFoodForm({ ...foodForm, preparationTimeMinutes: e.target.value })
              }
              className="input-field"
            />
          </div>
          <div className="space-y-2">
            <input
              type="text"
              placeholder="Unique Image URL"
              value={foodForm.image}
              onChange={(e) => setFoodForm({ ...foodForm, image: e.target.value })}
              className="input-field"
            />
            <p className="text-[11px] text-navy/55">
              Each menu item and room must use a unique photo.
            </p>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-gold-dark hover:underline">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? 'Uploading...' : 'Or upload image file'}
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
          </div>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm text-navy">
              <input
                type="checkbox"
                checked={foodForm.isVegetarian}
                onChange={(e) => setFoodForm({ ...foodForm, isVegetarian: e.target.checked })}
              />
              Vegetarian
            </label>
            <label className="flex items-center gap-2 text-sm text-navy">
              <input
                type="checkbox"
                checked={foodForm.isAvailable}
                onChange={(e) => setFoodForm({ ...foodForm, isAvailable: e.target.checked })}
              />
              Available
            </label>
          </div>
          <button type="submit" className="btn-primary w-full py-2.5">
            {editingFood ? 'Save Changes' : 'Create Dish'}
          </button>
        </form>
      </Modal>

      {/* Category Modal */}
      <Modal
        isOpen={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? 'Edit Category' : 'Add Category'}
      >
        <form onSubmit={handleCatSubmit} className="space-y-4">
          <input
            type="text"
            required
            placeholder="Category Name"
            value={catForm.name}
            onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
            className="input-field"
          />
          <textarea
            rows={2}
            placeholder="Description"
            value={catForm.description}
            onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
            className="input-field"
          />
          <input
            type="number"
            placeholder="Display Order"
            value={catForm.displayOrder}
            onChange={(e) => setCatForm({ ...catForm, displayOrder: Number(e.target.value) })}
            className="input-field"
          />
          <button type="submit" className="btn-primary w-full py-2.5">
            {editingCat ? 'Update Category' : 'Create Category'}
          </button>
        </form>
      </Modal>
    </div>
  );
};
