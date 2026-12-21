import CarouselModule from 'react-multi-carousel';
import 'react-multi-carousel/lib/styles.css';

import { useApiList } from '../../hooks/useApiList.js';
import { Container, Title } from './styles.js';

import { CardProduct } from '../CardProduct';
import { formatPrice } from '../../utils/formatPrice.js';

const Carousel = CarouselModule.default ?? CarouselModule;

export function OffersCarousel() {
  const [products] = useApiList('/products');
  const offers = products
    .filter((product) => product.offer)
    .map((product) => ({
      currencyValue: formatPrice(product.price),
      ...product,
    }));

  const responsive = {
    superLargeDesktop: {
      breakpoint: { max: 4000, min: 3000 },
      items: 5,
    },
    desktop: {
      breakpoint: { max: 3000, min: 1024 },
      items: 3,
    },
    tablet: {
      breakpoint: { max: 1024, min: 464 },
      items: 2,
    },
    mobile: {
      breakpoint: { max: 464, min: 0 },
      items: 1,
    },
  };

  return (
    <Container>
      <Title>Ofertas do Dia</Title>

      <Carousel
        responsive={responsive}
        infinite={true}
        partialVisible={false}
        itemClass="carousel-item"
      >
        {offers.map((product) => (
          <CardProduct key={product.id} product={product} />
        ))}
      </Carousel>
    </Container>
  );
}
