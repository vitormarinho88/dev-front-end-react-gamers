import { UserCircleIcon, ShoppingCartIcon } from '@phosphor-icons/react';
import { useResolvedPath } from 'react-router-dom';
import { useUser } from '../../hooks/useUser.js';

import {
  Container,
  Navigation,
  HeaderLink,
  Options,
  Profile,
  Logout,
  LinkContainer,
  Content,
} from './styles';

export function Header() {
  const { pathname } = useResolvedPath();

  const { logout, userInfo } = useUser();

  return (
    <Container>
      <Content>
        <Navigation>
          <div>
            <HeaderLink to="/home" $isActive={pathname === '/home'}>
              Home
            </HeaderLink>
            <hr />
            <HeaderLink to="/menu" $isActive={pathname === '/menu'}>
              Produtos
            </HeaderLink>
          </div>
        </Navigation>
        <Options>
          <Profile>
            <UserCircleIcon color="#333" size={24} />
            <div>
              <p>
                Olá , <span>{userInfo.name}</span>
              </p>
              <Logout onClick={logout}>Sair</Logout>
            </div>
          </Profile>
          <LinkContainer>
            <ShoppingCartIcon color="#fff" size={24} />
            <HeaderLink to="/carrinho">Carrinho</HeaderLink>
          </LinkContainer>
        </Options>
      </Content>
    </Container>
  );
}
