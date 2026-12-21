import { useState } from 'react';

import { useApiList } from '../../hooks/useApiList.js';
import {
  Container,
  Banner,
  ProductsContainer,
  CategoryMenu,
  CategoryButton,
} from './styles.js';
import { formatPrice } from '../../utils/formatPrice.js';
import { CardProduct } from '../../components/CardProduct';
import { ReturnButton } from '../../components/ReturnButton';
import { useLocation, useNavigate } from 'react-router-dom';

export function Menu() {
  const [categoryList] = useApiList('/categories');
  const categories = [{ id: 0, name: 'Todas' }, ...categoryList];
  const [productList] = useApiList('/products');
  const products = productList.map((product) => ({
    currencyValue: formatPrice(product.price),
    ...product,
  }));

  const navigate = useNavigate();

  const { search } = useLocation();

  const queryParams = new URLSearchParams(search);

  const [activeCategory, setActiveCategory] = useState(() => {
    const categoryId = +queryParams.get('categoria');

    if (categoryId) {
      return categoryId;
    }

    return 0;
  });

  const filtered =
    activeCategory === 0
      ? products
      : products.filter((product) => product.category_id === activeCategory);

  return (
    <Container>
      <Banner>
        <h1></h1>
        <ReturnButton
          onClick={() => {
            navigate('/home');
          }}
        >
          {' '}
        </ReturnButton>
      </Banner>

      <CategoryMenu>
        {categories.map((category) => (
          <CategoryButton
            key={category.id}
            $isActiveCategory={category.id === activeCategory}
            onClick={() => {
              navigate(
                {
                  pathname: '/menu',
                  search: `?categoria=${category.id}`,
                },
                {
                  replace: true,
                },
              );

              setActiveCategory(category.id);
            }}
          >
            {category.name}
          </CategoryButton>
        ))}
      </CategoryMenu>

      <ProductsContainer>
        {filtered.map((product) => (
          <CardProduct product={product} key={product.id} />
        ))}
      </ProductsContainer>
    </Container>
  );
}
