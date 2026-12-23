import React from 'react';
import { screen, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import App from '../App';

beforeEach(() => localStorage.clear());

async function add(task) {
  await userEvent.type(screen.getByRole('textbox', {name:'New task'}), task + '{enter}');
}
test('adds with Enter and the button', async () => {
  render(<App />);
  await add('review notes');
  expect(screen.getByText('Review notes')).toBeInTheDocument();
  await userEvent.type(screen.getByRole('textbox', {name:'New task'}), 'plan tomorrow');
  await userEvent.click(screen.getByRole('button', {name:'Add Todo'}));
  expect(screen.getByText('Plan tomorrow')).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem('todoArr'))).toEqual(['Review notes','Plan tomorrow']);
});
test('validates empty and duplicate tasks without dialogs', async () => {
  render(<App />);
  await userEvent.click(screen.getByRole('button', {name:'Add Todo'}));
  expect(screen.getByRole('alert')).toHaveTextContent('Enter a task');
  await add('Review');
  await add('review');
  expect(screen.getByRole('alert')).toHaveTextContent('already');
  expect(screen.getAllByRole('checkbox')).toHaveLength(1);
});
test('editing can be cancelled and saved; duplicate rename is rejected', async () => {
  render(<App />);
  await add('First');
  await add('Second');
  await userEvent.click(screen.getByRole('button', {name:'Edit First'}));
  await userEvent.click(screen.getByRole('button', {name:'Cancel'}));
  expect(screen.getByText('First')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', {name:'Edit First'}));
  let input=screen.getByRole('textbox', {name:'Edit task'});
  await userEvent.clear(input);
  await userEvent.type(input,'Second{enter}');
  expect(screen.getByRole('alert')).toHaveTextContent('already');
  await userEvent.clear(input);
  await userEvent.type(input,'Revised{enter}');
  expect(screen.getByText('Revised')).toBeInTheDocument();
  expect(screen.queryByText('First')).not.toBeInTheDocument();
});
test('completes, filters, reopens and persists', async () => {
  render(<App />);
  await add('Review');
  await add('Plan');
  await userEvent.click(screen.getByRole('checkbox',{name:'Review'}));
  expect(screen.getByText('Review')).toHaveClass('completed');
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow','50');
  expect(screen.getByRole('button',{name:'Edit Review'})).toBeDisabled();
  await userEvent.click(screen.getByRole('button',{name:/Completed 1/}));
  expect(screen.queryByText('Plan')).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('checkbox',{name:'Review'}));
  expect(screen.getByText('Nothing completed yet')).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem('completedTodos'))).toEqual([]);
});
test('deletes and restores the original completion status', async () => {
  render(<App />);
  await add('Review');
  await userEvent.click(screen.getByRole('checkbox',{name:'Review'}));
  await userEvent.click(screen.getByRole('button',{name:'Delete Review'}));
  expect(screen.queryByText('Review')).not.toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem('completedTodos'))).toEqual([]);
  await userEvent.click(screen.getByRole('button',{name:/Undo/}));
  expect(screen.getByRole('checkbox',{name:'Review'})).toBeChecked();
});
test('loads original storage and searches in place', async () => {
  localStorage.setItem('todoArr',JSON.stringify(['Existing task','Other task']));
  localStorage.setItem('completedTodos',JSON.stringify(['Existing task','Deleted task']));
  render(<App />);
  expect(screen.getByRole('checkbox',{name:'Existing task'})).toBeChecked();
  await userEvent.type(screen.getByRole('searchbox'),'other');
  expect(screen.queryByText('Existing task')).not.toBeInTheDocument();
  expect(screen.getByText('Other task')).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem('completedTodos'))).toEqual(['Existing task']);
});
test('examples are opt-in; dark theme persists', async () => {
  render(<App />);
  expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button',{name:'Try example tasks'}));
  expect(screen.getAllByRole('checkbox')).toHaveLength(6);
  await userEvent.click(screen.getByRole('button',{name:'Enable dark theme'}));
  expect(document.documentElement).toHaveAttribute('data-theme','dark');
  expect(localStorage.getItem('daymark-theme')).toBe('dark');
});

test('footer has current copyright year and links to the author portfolio', () => {
  render(<App />);
  expect(screen.getByText('DAYMARK © ' + new Date().getFullYear())).toBeInTheDocument();
  expect(screen.getByRole('link',{name:'Henrik Santos'})).toHaveAttribute('href','https://henriksantos.github.io/');
  expect(screen.getByRole('link',{name:'Henrik Santos'})).toHaveAttribute('rel','noopener noreferrer');
});
