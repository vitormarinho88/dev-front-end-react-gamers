import { yupResolver } from '@hookform/resolvers/yup';
import { useForm } from 'react-hook-form';
import * as yup from 'yup';
import Logo from '../../assets/gamers.svg';
import { Button } from '../../components/Button';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../../hooks/useUser.js';
import {
  Container,
  Form,
  InputContainer,
  LeftContainer,
  RightContainer,
  Title,
  Link,
} from './styles.js';

export function Login() {
  const navigate = useNavigate();
  const { login, status } = useUser();

  const schema = yup
    .object({
      email: yup
        .string()
        .email('Digite um e-mail válido')
        .required('O e-mail é obrigatorio'),
      password: yup
        .string()
        .min(6, 'A senha deve ter pelo menos 6 caracteres')
        .required('Digite uma senha'),
    })
    .required();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(schema),
  });

  const onSubmit = async (data) => {
    try {
      if (await login(data)) {
        toast.success('Seja Bem-Vindo(a)');
        navigate('/home', { replace: true });
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <Container>
      <LeftContainer>
        <img src={Logo} alt="logo-Gamers" />
      </LeftContainer>
      <RightContainer>
        <Title>
          Olá , seja bem vindo a <span>Gamers !</span>
          <br />
          Acesse com seu <span>Login e senha</span>
        </Title>
        {status === 'error' && (
          <p role="alert">
            Sessão não confirmada.{' '}
            <Link to="/home" reloadDocument>
              Verificar sessão
            </Link>
          </p>
        )}
        <Form onSubmit={handleSubmit(onSubmit)}>
          <InputContainer>
            <label>Email</label>
            <input type="email" {...register('email')} />
            <p>{errors?.email?.message}</p>
          </InputContainer>
          <InputContainer>
            <label>Senha</label>
            <input type="password" {...register('password')} />
            <p>{errors?.password?.message}</p>
          </InputContainer>
          <Button
            type="submit"
            disabled={isSubmitting || status === 'checking'}
          >
            🕹️
          </Button>
        </Form>
        <p>
          Não possui conta? <Link to="/cadastro">Clique aqui.</Link>
        </p>
      </RightContainer>
    </Container>
  );
}

//? => elvis operator , é como se fosse um if.
